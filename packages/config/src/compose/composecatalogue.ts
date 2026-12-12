/**
 * Catalogue devices composed into a configuration, one or several in one run.
 *
 * **What this is**: the whole of `compose-device.ts`'s composition lifted out of the command line, so
 * that one device and a list of them go through one derivation rather than a bin and a copy of it. A
 * catalogue device is looked up in the public infrared archive, its commands, its power as the
 * catalogue states it, its inputs where asked and its device mode (section
 * 285, or the compiler's whole layout) are composed with `composeDevice`,
 * `composeDeviceInputs`, `joinPowerOff` and `composeDeviceScreen`, in the order the bin used. Nothing is
 * stamped: a save stamps once, at the end, and a caller that composes several devices stamps the
 * result and not every step.
 *
 * **Several devices are composed one after another on the reparsed result of the one before**, which is
 * what chaining the bin did, and that is deliberate rather than a shortcut: every composer here reads
 * what it needs off the configuration it is given, so a device composed second sees the first exactly
 * as a later run of the bin would. A test holds the two equal byte for byte. What composing several at
 * once has to get right on top of that, and what Logitech's compiles of the same devices show:
 *
 * * **The identifiers** climb by one per device, `nextDeviceIdentifier` reading the one before's delay
 *   variables, and that is the order Logitech's numbering gives devices added together: on the six
 *   pairs of a test account's compile with and without the devices added, every added device is
 *   numbered above every device both hold, and the added ones in the order of their device list rows.
 * * **The device list** takes each device at its end, in the order composed, which is where Logitech's
 *   compiles put the added devices on all six pairs: after the account's own, in identifier order.
 * * **The variable numbers a device reports go stale** when a later device is composed: the power and
 *   input variables sit below `narrow` and stay, but the delay variables sit above it, and every later
 *   one byte insertion moves them up by one. So the result states every device's variables as numbered
 *   in the final configuration, read back by name.
 * * **The device count is bounded by the model**, eight on a Harmony 650, which is Logitech's own figure
 *   for an account, `maxDevices`. Refused before anything is composed, since a ninth device's composition
 *   would succeed and leave a configuration no Logitech account could have produced.
 *
 * **Two of its sections are modules of their own**, each re-exported here whole so every
 * name keeps its path: `donorinfrared.ts`, a donor device's infrared composed from the catalogue, and
 * `cataloguecodes.ts`, a catalogue command's code as the blocks a press sends.
 */
import { ArchiveError } from '../catalogue/archive.ts';
import type { CatalogueCommand, CatalogueDevice, CatalogueSource } from '../catalogue/catalogue.ts';
import type { DeviceDriving, DeviceInputs, DeviceState, DeviceTiming, DriveStep } from '../catalogue/driving.ts';
import { type Container, parse } from '../container/gspm.ts';
import type { DelayDefaults } from '../families/family.ts';
import { choicesOf, familyOf, sendsOf } from '../families/registry.ts';
import { irBlockWords, irGroups, irHeaderPointers } from '../infrared/ir.ts';
import { devices, deviceVariables, stateVariables } from '../inventory/inventory.ts';
import { nameOfLabel } from '../shared/core.ts';
import { type ComposeDevice, deviceRecords } from '../shared/devices.ts';
import { commandRecordRefusal, type ComposeLearned } from '../shared/infrared.ts';
import type { Pulse } from '../infrared/irframe.ts';
import {
  CODE_FROM_A_CONFIGURATION, inputsOver, powerOver, statesOver, pulsesOfRun, type RecipeDevice, type RecipeDevicePower,
} from '../recipe/recipe.ts';
import {
  archiveProtocolsByName, catalogueCode, catalogueCommandBlocks, cataloguePressRepeats, catalogueToggledCode,
} from './cataloguecodes.ts';
import {
  type ComposeCommand, type ComposedDevice, composeDevice, composeDeviceScreen, type ComposedScreen, ComposeError,
  type ComposePowerStep, type ComposeRow, type ComposeScreenRow, type JoinedPowerOff, joinPowerOff,
} from './compose.ts';
import { carriedLayout, deviceModeLayout, type DeviceModeLayout, type HardKey } from './devicemode.ts';
import { drivingSendingInputsEveryTime } from './alwayssend.ts';
import { catalogueDevicePower, type CataloguePower } from './devicepower.ts';
import { commandIndex, composeDeviceInputs, type ComposedInputs, heldSendKey, inputPlan } from './inputs.ts';
export * from './donorinfrared.ts';
export * from './cataloguecodes.ts';

/**
 * One entry of a device's own screen as a person states it, `CatalogueDeviceRequest.screen`: a command by its name with
 * the label drawn for it, or a subscreen with its name and entries.
 */
export type CatalogueScreenEntry =
  | { readonly command: string; readonly label?: string }
  | { readonly subscreen: string; readonly screen: readonly CatalogueScreenEntry[]; readonly colour?: string };

/** One catalogue device to compose, with the options `compose-device.ts` takes as flags. */
export interface CatalogueDeviceRequest {
  /** The catalogue folder and file, `devices/<manufacturer>/<model>.json` in the archive. */
  readonly manufacturer: string;
  readonly model: string;
  /** What the configuration calls the device: its name tree stem and its device list row. */
  readonly label: string;
  /**
   * The device's number in the document it comes from, which stays with it, `deviceNumbers`; what a family that keys
   * anything by the device derives that key from, `ComposeDevice.number`. Absent, the family numbers it past the
   * configuration's own devices.
   */
  readonly number?: number;
  /** Under `full`, the name its device mode pages carry where `label` would be too long; else `label`. */
  readonly title?: string;
  /** Every command the catalogue holds whose code composes, laid out as the compiler lays it. */
  readonly full?: boolean;
  /** Otherwise the commands asked for, in page order, and what each pad says, the names by default. */
  readonly commands?: readonly string[];
  readonly labels?: readonly string[];
  /** Which existing device list row's icon, and which device mode's key map shape, the device copies. */
  readonly iconLike?: string;
  readonly keysLike?: string;
  /** False sends the first command both ways rather than the catalogue's power steps. Default true. */
  readonly powerSteps?: boolean;
  /** False leaves the device out of the lists that switch devices off. Default true. */
  readonly powerOff?: boolean;
  /**
   * **The device is always on**, `RecipeDevice.power.alwaysOn`: its power variable starts at 1,
   * `ComposeDevice.alwaysOn`, and it joins no list that switches devices off, as `powerOff` false leaves it out.
   */
  readonly alwaysOn?: boolean;
  /** Compose the catalogue's inputs and states too, the 600 family and the Harmony One. Default false. */
  readonly inputs?: boolean;
  /**
   * The two delays in tenths, which win over the catalogue's: both on the 600 family, the power on delay
   * alone on the Harmony One, which carries no inter device delay of a device's own.
   */
  readonly powerOnDelay?: number;
  readonly interDeviceDelay?: number;
  /**
   * How commands of the device are sent where a person tuned them, by the catalogue's command name, `CommandSending`:
   * each value stands over the catalogue's on every record built from that command, its own, a power step sending it
   * and an input step sending it, so it applies wherever the command is sent. A name the codeset does not hold, or
   * whose code does not compose, is refused rather than passed over.
   */
  readonly sending?: Readonly<Record<string, CommandSending>>;
  /**
   * **The device's codes held as pulses**, by command name, the document's `RecipeLearnedCode`: each the command's code
   * over the catalogue's code of the same name, or a command of its own beside the catalogue's, after them in the order
   * given. Its record is the code as stated, `ComposeCommand.learned`, wherever the command is sent: its own, a power
   * step and an input step sending it. A person's tuning of how such a command is sent is refused, since the runs are
   * its record.
   */
  readonly learned?: Readonly<Record<string, ComposeLearned>>;
  /**
   * **The device's own screen as a person states it**, under `full`: every entry whole and in order, a command of the
   * device by its name and the label drawn for it, the command's name where none is given, laid on the device's pages
   * in place of the catalogue's layout. The keys keep the layout's. Each entry runs the list the command's own key
   * would, `commandList`; a command the device is not composed with, or whose code does not compose, is refused.
   *
   * **An entry may open a subscreen**, `{ subscreen, screen }`, the subscreen's name drawn on the entry and its
   * own entries laid on a subscreen, which a family builds where its screens state so.
   */
  readonly screen?: readonly CatalogueScreenEntry[];
  /**
   * **How a person states the device is switched and moved between its inputs and states**, over the catalogue's,
   * `StatedDriving`: the power variable, the input variable and the state variables are composed from the two together
   * as from the catalogue's alone, a device with no power among them.
   */
  readonly stated?: StatedDriving;
  /**
   * **The commands of the definition a person took away**, by the catalogue's name, the document's
   * `RecipeCommand.removed`: no record, no key and no page entry carries one. The layout is worked out over every
   * command and each taken away dropped after, `carriedLayout`, so a key that would have sent one is left unbound and
   * the next entry takes its place on the page, as the family's maps answer a device's default map, `resolveMaps`. A
   * name the codeset does not hold is refused, as is a power, input or state step that still sends one, since that
   * step would send a command the person took away.
   */
  readonly removed?: readonly string[];
}

/**
 * **A person's power, inputs, states and timing for a catalogue device**, the document's `RecipeDevice.power`,
 * `RecipeDevice.inputs`, `RecipeDevice.states` and `RecipeDevice.timing`, which stand over the catalogue's, power,
 * inputs and timing member by member, `powerOver` and `inputsOver`, and each state whole, `statesOver`, wherever the
 * composer reads the device's driving: its power steps and their delays, its input plan with the states it sets, the
 * count a press sends and the judgement of its power before a build. Generic: every family that composes catalogue
 * devices through this module reads the device's driving here.
 */
export interface StatedDriving {
  readonly power?: RecipeDevicePower;
  readonly inputs?: Partial<DeviceInputs>;
  /**
   * **The delays and repeat counts the document states**, each member over the catalogue's of that name, so it lands
   * wherever the catalogue's would: the power steps' delays, `catalogueDevicePower`, the input plan's waits, `inputPlan`,
   * and the count a press sends a code whose family states none, `cataloguePressRepeats`. A member the model's family
   * keeps no place for never gets here, since every build's guard refuses a document stating it first, `VERSION_TWO`.
   */
  readonly timing?: Partial<DeviceTiming>;
  /**
   * The states the document states, each whole in place of the catalogue's state of that name, `statesOver`.
   */
  readonly states?: Readonly<Record<string, DeviceState>>;
  /**
   * **Every input sent every time an activity puts the device on one**, `RecipeDevice.alwaysSendInput`: every state an
   * input sets, the catalogue's or the person's, written to be sent on every write, `drivingSendingInputsEveryTime`.
   */
  readonly alwaysSendInput?: true;
}

/**
 * The catalogue's driving of a device with a person's power, inputs and states over it, `StatedDriving`: the one
 * reading of the three together, which a takeover asks too when it judges what to state. Every input sent every time
 * where the person says so, after the rest is put together, so it reaches the person's states as the catalogue's.
 */
export function drivingStated(driving: DeviceDriving, stated: StatedDriving | undefined): DeviceDriving {

  const nothing = stated === undefined
    || (stated.power === undefined && stated.inputs === undefined && stated.states === undefined
      && stated.timing === undefined && stated.alwaysSendInput === undefined);
  if (nothing) return driving;

  const power = stated.power === undefined ? driving.power : powerOver(driving.power, stated.power);
  const inputs = stated.inputs === undefined ? driving.inputs : inputsOver(driving.inputs, stated.inputs) as DeviceInputs | undefined;
  const states = stated.states === undefined ? driving.states : statesOver(driving.states, stated.states);
  // Member by member: a member stated stands over the catalogue's, one left out keeps it.
  const timing: DeviceTiming = {
    ...driving.timing,
    ...stated.timing,
  };
  const {
    power: _power,
    inputs: _inputs,
    states: _states,
    ...rest
  } = driving;

  const together: DeviceDriving = {
    ...rest,
    timing,
    ...(power === undefined ? {} : { power }),
    ...(inputs === undefined ? {} : { inputs }),
    ...(states === undefined ? {} : { states }),
  };

  return stated.alwaysSendInput === true ? drivingSendingInputsEveryTime(together) : together;

}

/**
 * **How one command is sent where a person tuned it**, in what the composer takes: the document's `RecipeSending` with
 * its times in the units a record stores, every value of it, each a property of the stored code.
 *
 * * `copies`, how many times one press sends the code: the count `catalogueCommandBlocks` builds a press at, standing
 *   over the device's and the family's, `reference/infrared/sending.md`, "How many times a press sends a code".
 * * `holdMs`, a press that sends for that long: the record becomes the long press version with no held block,
 *   `ComposeCommand.holdMs`, "Holding the power key for a stated time" on the same page, its frames counted at the
 *   length the code is played, `ComposeCommand.holdAsPlayed`, so the remote sends the hold at least and less than one
 *   frame more. So a command held for a time no longer repeats while its key is down, which is what holding for a time
 *   means.
 * * `leadInUs`, the silence in front of the first block, in microseconds, the unit a block's words store:
 *   `ComposeCommand.leadInUs`, "How Logitech's compiler spells a block" on the same page.
 * * `heldDelayUs`, how long a held key waits before its first repeat, counted from the press's first frame, and
 *   `heldPaceUs`, how long each repeat then takes: the first block's length after its lead in and the held block's
 *   length, `ComposeCommand.heldDelayUs` and `heldPaceUs`, `reference/config-format/infrared-records.md`, "Once, held
 *   and tail". **Only on the command's own records**, the ones a key, a screen entry, an input step and a sequence
 *   send, which repeat while held: a power step's record is never held by the remote and keeps the length its code
 *   gives it, `tunedPower`.
 */
export interface CommandSending {
  readonly copies?: number;
  readonly holdMs?: number;
  readonly leadInUs?: number;
  readonly heldDelayUs?: number;
  readonly heldPaceUs?: number;
}

/**
 * **A device's codes held as pulses as the composer takes them**, `CatalogueDeviceRequest.learned`, by command name, from
 * the document's `RecipeLearnedCode`: the carrier, and the code's runs as one group and its toggled runs as a second.
 * Undefined where the device states none. A code in the catalogue's notation is not here: no build reads one, and every
 * build's guard refuses it first, `VERSION_TWO`.
 */
export function learnedCodesOf(device: RecipeDevice): Readonly<Record<string, ComposeLearned>> | undefined {

  const out: Record<string, ComposeLearned> = {};

  for (const [name, command] of Object.entries(device.commands ?? {})) {
    const code = command.code;
    if (code === undefined || !('learned' in code)) continue;
    // Each run as the durations it alternates, `pulsesOfRun`, word for word as a block stores them.
    const runs = (group: { readonly learned: readonly number[]; readonly held?: readonly number[]; readonly release?: readonly number[] }) => ({
      once: pulsesOfRun(group.learned),
      ...(group.held === undefined ? {} : { held: pulsesOfRun(group.held) }),
      ...(group.release === undefined ? {} : { release: pulsesOfRun(group.release) }),
    });
    out[name] = {
      periodNs: code.periodNs,
      groups: [runs(code), ...(code.toggled === undefined ? [] : [runs(code.toggled)])],
    };
  }

  return Object.keys(out).length === 0 ? undefined : out;

}

/** One device as composed, and what the composition chose, for a caller to report. */
export interface ComposedCatalogueDevice {
  /** The configuration after this device, not stamped. */
  readonly bytes: Uint8Array;
  readonly request: CatalogueDeviceRequest;
  readonly catalogue: { manufacturer: string; model: string; commands: number };
  /** The catalogue names composed, in record order: the screen's commands, then the inputs' own. */
  readonly commandNames: readonly string[];
  /** How many of those the screen shows, the first ones. */
  readonly onScreen: number;
  /** Under `full`, the catalogue's commands whose codes do not compose and were left out. */
  readonly leftOut: readonly string[];
  readonly power?: CataloguePower;
  readonly device: ComposedDevice;
  readonly inputs?: ComposedInputs;
  readonly joined?: JoinedPowerOff;
  readonly screen: ComposedScreen;
  /**
   * **The screen the device's layout gives it**, each row the label drawn and the list it runs, where a person stated
   * another, `CatalogueDeviceRequest.screen`, and so the pages hold theirs. What an activity's keypad rule reads of the
   * device, since an activity is derived from its devices' default maps and never from what a person chose for a device,
   * `families/maps.ts`. Absent where the pages hold the layout's own.
   */
  readonly layoutScreen?: readonly ComposeRow[];
}

/** One device's state variables as numbered in the final configuration, read back by name. */
export interface FinalDeviceVariables {
  readonly label: string;
  readonly identifier?: number;
  /** Absent for a device composed with no power to switch, `ComposeDevice.noPower`. */
  readonly power?: number;
  readonly powerOnDelay?: number;
  readonly interDeviceDelay?: number;
  /** Every variable whose name carries the device's label or identifier, by name. */
  readonly byName: ReadonlyMap<string, number>;
}

export interface ComposedCatalogueDevices {
  readonly bytes: Uint8Array;
  readonly devices: readonly ComposedCatalogueDevice[];
  /** Each device's variables in the final numbering, index for index with `devices`. */
  readonly variables: readonly FinalDeviceVariables[];
}

/**
 * What composing a catalogue device decides before anything is written: the commands and their codes, the
 * power steps, the inputs' own commands, and the device `composeDevice` is handed. `composeCatalogueDevice`
 * composes it, and `composeDonorDeviceInfrared` puts its records in a donor device's place,
 * so the two cannot disagree about what a catalogue device's records are.
 */
export interface CatalogueDevicePlan {
  readonly entry: CatalogueDevice;
  readonly available: CatalogueCommand[];
  readonly driving: DeviceDriving;
  /** The commands asked for or, under `full`, every one whose code composes, in catalogue order. */
  readonly wanted: readonly string[];
  readonly labels: readonly string[];
  /**
   * `wanted`, then the inputs' own commands, then each command an input holds for a time, under the command's own name:
   * one name per command record, in record order. A name is first found at the command's own record, `commandIndex`.
   */
  readonly commandNames: readonly string[];
  /**
   * **The record of each send an input holds for a time**, by `heldSendKey`, its place among the device's commands: the
   * long press version of the code, `ComposeCommand.holdMs`, a record of its own beside the one the command's key
   * sends, which `composeDeviceInputs` sends for that step.
   */
  readonly held: ReadonlyMap<string, number>;
  readonly leftOut: readonly string[];
  readonly layout: ReturnType<typeof deviceModeLayout> | undefined;
  readonly power: CataloguePower | undefined;
  readonly plan: ReturnType<typeof inputPlan> | undefined;
  /** What `composeDevice` takes. */
  readonly device: ComposeDevice;
}

/**
 * A catalogue device's codes as every composer here reads them: its entry, its commands, the first code of each name,
 * its driving, and the judgement of whether a code composes, with the blocks that judgement derives. One reading
 * behind two questions, `catalogueDevicePlan`, what a composition carries and how, and `catalogueCommandsCarried`, which
 * of the device's commands a configuration can be given at all, so that what a family's maps say a device carries is
 * what its build carries.
 */
interface CatalogueCodes {
  readonly entry: CatalogueDevice;
  readonly available: CatalogueCommand[];
  /** The first code of each name, in catalogue order. */
  readonly byName: ReadonlyMap<string, string>;
  readonly driving: DeviceDriving;
  readonly composable: (keycode: string) => boolean;
  readonly withBlocks: <T extends { stated: string }>(one: T) => T;
  /**
   * The command `name` as the composer takes it with a person's tuning, `CommandSending`: `withBlocks`, its blocks
   * built at the person's count where one is stated, and the hold and the lead in put on it. Exactly `withBlocks` where
   * nothing is stated, so an untuned device is composed as before. Refuses, naming the command, where the count cannot
   * be built, rather than composing the command at the catalogue's count.
   */
  readonly tuned: <T extends TunableCommand>(name: string, one: T, sending: CommandSending | undefined) => T;
}

/** What a person's tuning is put on: a command, `ComposeCommand`, or a power step sending one, `ComposePowerStep`. */
type TunableCommand = {
  readonly stated: string;
  readonly holdMs?: number;
  readonly holdAsPlayed?: true;
  readonly leadInUs?: number;
  readonly heldDelayUs?: number;
  readonly heldPaceUs?: number;
};

/**
 * The key a code held as pulses stands under among a device's keycodes, `CatalogueCodes.byName`: a character no keycode
 * of the catalogue's notation holds, then the command's name, so the codes of one device keep apart from the codeset's
 * and from each other, and every judgement below asks `learnedOf` before it reads a keycode.
 */
const LEARNED_KEY = '\u0000';

/**
 * **Every command name of a device with its keycode, in the order a layout reads them**: the first of each name in the
 * codeset, since a codeset can state one name twice and the first is what every calibration here took, and then each
 * code held as pulses, over the codeset's code of its name or after the codeset's names, under `LEARNED_KEY`. The one
 * reading of a device's names, for `catalogueCodes` and for `catalogueScreenNames`.
 */
function codesByName(
  available: readonly CatalogueCommand[],
  learned: Readonly<Record<string, ComposeLearned>> | undefined,
): Map<string, string> {

  const byName = new Map<string, string>();

  for (const command of available) if (!byName.has(command.name)) byName.set(command.name, command.keycode);

  for (const name of Object.keys(learned ?? {})) byName.set(name, `${LEARNED_KEY}${name}`);

  return byName;

}

function catalogueCodes(
  archive: CatalogueSource,
  manufacturer: string,
  model: string,
  learned?: Readonly<Record<string, ComposeLearned>>,
  stated?: StatedDriving,
): CatalogueCodes {
  const entry = archive.device(manufacturer, model);
  if (entry.codeset === undefined || entry.codeset === null) {
    throw new ComposeError(`${manufacturer} ${model} states no codeset`);
  }
  const available = archive.commands(entry.codeset);
  const byName = codesByName(available, learned);

  // The device's codes held as pulses, by the key each stands under in `byName`.
  const own = new Map<string, ComposeLearned>();
  for (const [name, code] of Object.entries(learned ?? {})) own.set(`${LEARNED_KEY}${name}`, code);
  const learnedOf = (keycode: string): ComposeLearned | undefined => own.get(keycode);

  // A code whose family states no repeat count is composed at the device's count, from the
  // family's definition in the archive; the device's count is judged once, over its whole codeset.
  const driving = drivingStated(archive.driving(manufacturer, model), stated);
  const protocols = archiveProtocolsByName(archive);
  const press = cataloguePressRepeats(driving, available.map((one) => one.keycode), protocols);
  const derived = new Map<string, ReturnType<typeof catalogueCommandBlocks>>();
  const blocksOf = (keycode: string) => {
    if (!derived.has(keycode)) derived.set(keycode, catalogueCommandBlocks(keycode, press, protocols));
    return derived.get(keycode);
  };
  const toggledOf = new Map<string, ReturnType<typeof catalogueToggledCode>>();
  const flippedOf = (keycode: string) => {
    if (!toggledOf.has(keycode)) toggledOf.set(keycode, catalogueToggledCode(keycode, press, protocols));
    return toggledOf.get(keycode);
  };
  /**
   * True where the table composes the code or its blocks were derived at the device's count, and where
   * its toggle bit flipped composes as well, since a toggling code's record carries both.
   */
  const composable = (keycode: string): boolean => {
    if (learnedOf(keycode) !== undefined) return true;
    const blocks = blocksOf(keycode);
    const toggled = flippedOf(keycode);
    return (blocks === undefined || !('refusal' in blocks)) && (toggled === undefined || !('refusal' in toggled));
  };
  /**
   * The command as the composer takes it: the code as its definition reads it, its derived
   * blocks where it has them, and the code with its toggle bit flipped where it toggles, section
   * 365, which becomes the record's second pointer group.
   */
  const withBlocks = <T extends { stated: string }>(one: T): T => {
    const held = learnedOf(one.stated);
    if (held !== undefined) return { ...one, learned: held };
    const blocks = blocksOf(one.stated);
    const read = catalogueCode(one.stated, protocols);
    const toggled = flippedOf(one.stated);
    const withRead = read === undefined ? one : { ...one, read };
    const withToggled = toggled === undefined || 'refusal' in toggled ? withRead : { ...withRead, toggled };
    return blocks === undefined || 'refusal' in blocks ? withToggled : { ...withToggled, blocks };
  };
  /**
   * `withBlocks` at a person's count, `copies`: both groups of the record built at it by the one derivation a device's
   * count takes, `catalogueCommandBlocks`, and a refusal of either thrown rather than the command composed at the
   * catalogue's count, which is what leaving out the blocks would do. Not cached: a person tunes a few commands.
   */
  const atCount = <T extends { stated: string }>(name: string, one: T, copies: number): T => {

    const refused = (why: string): never => {
      throw new ComposeError(`${name} cannot be sent ${copies} ${copies === 1 ? 'time' : 'times'} a press: ${why}`);
    };

    const blocks = catalogueCommandBlocks(one.stated, press, protocols, { copies });
    if (blocks !== undefined && 'refusal' in blocks) refused(blocks.refusal);
    const toggled = catalogueToggledCode(one.stated, press, protocols, { copies });
    if (toggled !== undefined && 'refusal' in toggled) refused(toggled.refusal);
    const read = catalogueCode(one.stated, protocols);

    return {
      ...one,
      ...(read === undefined ? {} : { read }),
      ...(toggled === undefined || 'refusal' in toggled ? {} : { toggled }),
      ...(blocks === undefined || 'refusal' in blocks ? {} : { blocks }),
    };

  };
  const tuned = <T extends TunableCommand>(name: string, one: T, sending: CommandSending | undefined): T => {

    if (sending === undefined) return withBlocks(one);
    if (learnedOf(one.stated) !== undefined) {
      throw new ComposeError(`${name} is a code held as pulses, and how it is sent is built as its runs state it, not tuned`);
    }
    const blocked = sending.copies === undefined ? withBlocks(one) : atCount(name, one, sending.copies);

    // The hold, the lead in, the held wait and the pace are the composer's own per command parameters, so they go on as
    // they are: a person's stands over a power step's hold from the catalogue and over the lead in the family gives a
    // power step. A power step is handed no wait or pace, `tunedPower`.
    return {
      ...blocked,
      // A person's hold is counted at the length the code is played, so it is the least the remote sends.
      ...(sending.holdMs === undefined ? {} : { holdMs: sending.holdMs, holdAsPlayed: true }),
      ...(sending.leadInUs === undefined ? {} : { leadInUs: sending.leadInUs }),
      ...(sending.heldDelayUs === undefined ? {} : { heldDelayUs: sending.heldDelayUs }),
      ...(sending.heldPaceUs === undefined ? {} : { heldPaceUs: sending.heldPaceUs }),
    };

  };
  return { entry, available, byName, driving, composable, withBlocks, tuned };
}

/**
 * **A device's codes without the commands a person took away**, `CatalogueDeviceRequest.removed`: their names gone from
 * `byName`, which every later step of a composition names and sends by, so no record, key or page entry is made for
 * one. The layout is not worked out from these: it is worked out over the codeset's every name and what is not carried
 * dropped after, `carriedLayout`, so a key whose command is taken away is left unbound, since the person who took it
 * away wants that key to send nothing, not the next command its key table prefers. The press count stays judged over
 * the whole codeset, as `catalogueCodes` judges it, since taking one command away changes how none of the others is
 * sent.
 *
 * Refused, naming `where`: a name the codeset does not hold, since a mark naming no command takes nothing away; and a
 * step of the device's power, inputs, states or channel tuning, the person's over the definition's, that still sends
 * one, since that step would send a command the person took away. The toolkit's check lists both before a build.
 */
function withoutTakenAway(
  codes: CatalogueCodes,
  removed: readonly string[] | undefined,
  where: string,
): CatalogueCodes {

  if (removed === undefined || removed.length === 0) return codes;

  for (const name of removed) {
    if (!codes.byName.has(name)) throw new ComposeError(`${where} has no command called ${name} to take away`);
  }

  const gone = new Set(removed);
  const sent = drivingListsSending(codes.driving, gone);
  if (sent !== undefined) {
    throw new ComposeError(`${where} sends ${sent.command} in its ${sent.list}, and ${sent.command} is taken away`);
  }

  const byName = new Map([...codes.byName].filter((entry) => !gone.has(entry[0])));

  return {
    ...codes,
    byName,
  };

}

/**
 * The first list of a device's driving that sends one of `commands`, with the list named as the toolkit names it, or
 * undefined where none does: the power's on, off, toggle and reset, the channel tuning's four, the inputs' next,
 * previous, start and finish and each input's own steps, and each state's ways to its values and its own four lists.
 */
function drivingListsSending(
  driving: DeviceDriving,
  commands: ReadonlySet<string>,
): { readonly list: string; readonly command: string } | undefined {

  const { power, channelTuning, inputs, states } = driving;
  const lists: [string, readonly DriveStep[] | undefined][] = [
    ...(['on', 'off', 'toggle', 'onReset'] as const).map((one): [string, readonly DriveStep[] | undefined] => [`power ${one}`, power?.[one]]),
    ...(['start', 'finish', 'greaterTen', 'greaterHundred'] as const)
      .map((one): [string, readonly DriveStep[] | undefined] => [`channel tuning ${one}`, channelTuning?.[one]]),
    ...(['next', 'previous', 'start', 'finish'] as const)
      .map((one): [string, readonly DriveStep[] | undefined] => [`inputs ${one}`, inputs?.[one]]),
    ...(inputs?.list ?? []).map((one): [string, readonly DriveStep[] | undefined] => [`input ${one.name}`, one.commands]),
    ...[...(states ?? new Map<string, DeviceState>())].flatMap(([name, state]): [string, readonly DriveStep[] | undefined][] => [
      ...(['next', 'previous', 'start', 'finish'] as const)
        .map((one): [string, readonly DriveStep[] | undefined] => [`state ${name} ${one}`, state[one]]),
      ...state.values.flatMap((value) => (value.select ?? [])
        .map((way): [string, readonly DriveStep[] | undefined] => [`state ${name} ${value.name}`, way.steps])),
    ]),
  ];

  for (const [list, steps] of lists) {
    const step = (steps ?? []).find((one) => (one.kind === 'send' || one.kind === 'hold') && commands.has(one.command));
    if (step !== undefined && 'command' in step) return { list, command: step.command };
  }

  return undefined;

}

/**
 * The commands a person tuned that the codeset does not hold, or whose code does not compose, refused in the words a
 * composition refuses them with: a tuning of a command the device is not given would be a value no record carries.
 */
function refuseUntunable(codes: CatalogueCodes, sending: Readonly<Record<string, CommandSending>> | undefined, where: string): void {
  for (const name of Object.keys(sending ?? {})) {
    const keycode = codes.byName.get(name);
    if (keycode === undefined) throw new ComposeError(`${where} has no command called ${name}, so how it is sent cannot be built`);
    if (!codes.composable(keycode)) {
      throw new ComposeError(`${where}'s ${name} has a code that does not compose, so it is not sent and how it is sent cannot be built`);
    }
  }
}

/**
 * **What of a person's tuning reaches a step held for a time**, a power step or an input's held send: the count, the
 * hold and the lead in, and not the held wait or the pace, since the step's record is one block the remote never
 * repeats, so there is no repeat for either to time.
 */
function stepSending(one: CommandSending | undefined): CommandSending | undefined {

  if (one === undefined) return undefined;

  return {
    ...(one.copies === undefined ? {} : { copies: one.copies }),
    ...(one.holdMs === undefined ? {} : { holdMs: one.holdMs }),
    ...(one.leadInUs === undefined ? {} : { leadInUs: one.leadInUs }),
  };

}

/**
 * A catalogue device's power steps with a person's tuning of the commands they send, `CatalogueCodes.tuned`, the
 * catalogue's names beside the steps step for step, `CataloguePower.onCommands`: the one derivation of a tuned power
 * step, for a composition and for the check of a tuning before one.
 *
 * **The count, the hold and the lead in reach a step; the held wait and the pace do not.** A step's record is one block
 * the remote never repeats, `deviceRecords` in `shared/devices.ts`, so there is no repeat for either to time, and the
 * step keeps the length its code gives it rather than the command's held wait written into a block nothing waits on.
 */
function tunedPower(
  codes: CatalogueCodes,
  power: CataloguePower,
  sending: Readonly<Record<string, CommandSending>> | undefined,
): CataloguePower {

  const steps = (all: readonly ComposePowerStep[], names: readonly string[]): ComposePowerStep[] => all
    .map((one, k) => codes.tuned(names[k]!, one, stepSending(sending?.[names[k]!])));

  return {
    ...power,
    powerOn: steps(power.powerOn, power.onCommands),
    powerOff: steps(power.powerOff, power.offCommands),
  };

}

/**
 * **Why the composer refuses a catalogue device's power**, in the words it refuses it with, or undefined where it takes
 * it: the device's power and delays as the catalogue states them, with a person's power over them, `StatedDriving`,
 * its codes held as pulses among its commands, `catalogueDevicePower`, run and thrown away. A power no compile here shows composed, `none` among them, a device the
 * configuration switches neither on nor off, is one. Undefined too where the device cannot be read, which the build
 * refuses on first. Asked by the check of a document before a build, `devicePowerRefusals` in `shared/setup.ts`, so a
 * document refused there is one the build refuses. Generic: every family that composes catalogue devices through this
 * module makes each a power variable from these steps.
 */
export function cataloguePowerRefusal(
  archive: CatalogueSource,
  device: { readonly manufacturer: string; readonly model: string },
  learned?: Readonly<Record<string, ComposeLearned>>,
  stated?: StatedDriving,
): string | undefined {

  let codes: CatalogueCodes;
  try {
    codes = catalogueCodes(archive, device.manufacturer, device.model, learned, stated);
  } catch (error) {
    if (error instanceof ArchiveError || error instanceof ComposeError) return undefined;
    throw error;
  }

  try {
    catalogueDevicePower(codes.driving, (one) => codes.byName.get(one));
    return undefined;
  } catch (error) {
    if (error instanceof ComposeError) return error.message;
    throw error;
  }

}

/**
 * **Why a catalogue device's repeat count, with a person's over the catalogue's, cannot be built**, in the words the
 * composer judges it with, `cataloguePressRepeats`, or undefined where it can: a count of 0, or a count the family of
 * one of the device's codes states otherwise. Where the composer meets either it leaves out every code whose family
 * states no count, so a person's count is refused before a build rather than lose those commands. Undefined too where
 * the device cannot be read, which the build refuses on first. Asked by the check of a document before a build,
 * `deviceTimingRefusals` in `shared/setup.ts`. Generic: the count is a property of the codes on every family that
 * composes catalogue devices through this module.
 */
export function cataloguePressRefusal(
  archive: CatalogueSource,
  device: { readonly manufacturer: string; readonly model: string },
  stated: StatedDriving,
): string | undefined {

  let keycodes: string[];
  let driving: DeviceDriving;
  try {
    const entry: CatalogueDevice = archive.device(device.manufacturer, device.model);
    if (entry.codeset === undefined || entry.codeset === null) return undefined;
    keycodes = archive.commands(entry.codeset).map((one) => one.keycode);
    driving = drivingStated(archive.driving(device.manufacturer, device.model), stated);
  } catch (error) {
    if (error instanceof ArchiveError || error instanceof ComposeError) return undefined;
    throw error;
  }

  const press = cataloguePressRepeats(driving, keycodes, archiveProtocolsByName(archive));

  return 'refusal' in press ? press.refusal : undefined;

}

/**
 * **Why a person's tuning of one command of a catalogue device cannot be built**, in the words a composition of the
 * device refuses it with, or undefined where it can: the command named and composable, its record built with the
 * tuning, and each power step of the catalogue's that sends it built with it too, each by the derivation the composer
 * runs, `CatalogueCodes.tuned` and `commandRecordRefusal`, and thrown away. Asked by the check of a document before a
 * build, `commandSendingRefusals` in `shared/sending.ts`, so a document refused there is one the build refuses.
 * Generic: the records are base slot 5's on every family that composes catalogue devices through this module.
 */
export function catalogueSendingRefusal(
  archive: CatalogueSource,
  device: { readonly manufacturer: string; readonly model: string; readonly stated?: StatedDriving },
  name: string,
  sending: CommandSending,
): string | undefined {

  const where = `${device.manufacturer} ${device.model}`;
  try {
    // With a person's driving over the catalogue's, as the composition builds the command: a repeat count they state is
    // the count the command's record is built at where its own tuning states none.
    const codes = catalogueCodes(archive, device.manufacturer, device.model, undefined, device.stated);
    refuseUntunable(codes, { [name]: sending }, where);

    const own = codes.tuned(name, { stated: codes.byName.get(name)! }, sending);
    const records: ComposeCommand[] = [own];
    // The power steps sending the command, where the catalogue states a power the composer takes; a device whose
    // power it does not take is refused by the composition for that, whatever is tuned.
    let power: CataloguePower | undefined;
    try {
      power = catalogueDevicePower(codes.driving, (one) => codes.byName.get(one));
    } catch (error) {
      if (!(error instanceof ComposeError)) throw error;
    }
    if (power !== undefined) {
      const tunedSteps = tunedPower(codes, power, { [name]: sending });
      const sent = [
        ...tunedSteps.powerOn.filter((_, k) => power!.onCommands[k] === name),
        ...tunedSteps.powerOff.filter((_, k) => power!.offCommands[k] === name),
      ];
      // Each step as the record `deviceRecords` makes of it, the records after the command's own.
      if (sent.length > 0) {
        const device = {
          label: 'Tuned',
          commands: [own],
          powerOn: sent,
          powerOff: sent,
        };
        records.push(...deviceRecords(device).sends.slice(1));
      }
    }

    for (const record of records) {
      const why = commandRecordRefusal(record);
      // The composer names a record by its code as the catalogue writes it, `ComposeCommand.stated`, a notation that
      // tells a person choosing a hold or a pace nothing. The caller says which device's which command this is, so the
      // notation gives way to "its code", by the record's own string and never by a pattern.
      // A record with no notation, a learned code's, has none to replace, and an empty string would match everywhere.
      if (why !== undefined) return record.stated === '' ? why : why.replaceAll(record.stated, 'its code');
    }
  } catch (error) {
    if (error instanceof ComposeError) return error.message;
    throw error;
  }

  return undefined;

}

/** One command of a catalogue device by its name, and whether a composed configuration carries it. */
export interface CatalogueCommandCarried {
  readonly name: string;
  readonly carried: boolean;
}

/**
 * **Which of a catalogue device's commands a whole composition carries**, every name of its codeset once, the first
 * code of each, in catalogue order, each with whether its code composes: the commands `catalogueDevicePlan` takes under
 * `full` are exactly the carried ones, and the rest are its `leftOut`. Asked by a family's maps, `FamilyMaps.commands`,
 * so the default map a person is shown leaves out what the build leaves out, from the same judgement
 * rather than a copy of it.
 *
 * Generic: the judgement is the shared composer's and asks no family. Whether a configuration of a family can carry a
 * code is the same question on every compiled family that composes catalogue devices through this module, the Harmony
 * One, the 600, 650 and 700, and the 300 and 350.
 */
export function catalogueCommandsCarried(
  archive: CatalogueSource,
  manufacturer: string,
  model: string,
  learned?: Readonly<Record<string, ComposeLearned>>,
  stated?: StatedDriving,
): CatalogueCommandCarried[] {
  // With a person's driving over the catalogue's, since a repeat count they state decides which codes compose.
  const { byName, composable } = catalogueCodes(archive, manufacturer, model, learned, stated);
  return [...byName].map(([name, keycode]) => ({ name, carried: composable(keycode) }));
}

/**
 * **The commands a whole catalogue device's own screen shows**, in the order it shows them: the device laid out by
 * `hardKeys`, its family's `Family.deviceModeKeys`, over every name of its codeset, and of the screen's names those
 * whose code composes, `wholeDeviceScreen`, as `composeCatalogueDevice` lays a device out under `full`. A command a key
 * takes is not on it. Asked before anything is built, by a rule that holds an activity's screen to what its devices'
 * own screens show, `screenCommandRefusals`.
 */
export function catalogueScreenCommands(
  archive: CatalogueSource,
  device: {
    readonly manufacturer: string;
    readonly model: string;
    readonly learned?: Readonly<Record<string, ComposeLearned>>;
    readonly stated?: StatedDriving;
    /** The commands a person took away, which leave their keys unbound, `CatalogueDeviceRequest.removed`. */
    readonly removed?: readonly string[];
  },
  hardKeys: readonly HardKey[],
): string[] {

  const codes = catalogueCodes(
    archive,
    device.manufacturer,
    device.model,
    device.learned,
    device.stated,
  );
  const { byName, composable } = codes;
  // Laid out over every name and what the person took away then dropped, as the composer lays the device out.
  const removed = new Set(device.removed);
  const wanted = [...byName]
    .filter((entry) => composable(entry[1]) && !removed.has(entry[0]))
    .map((entry) => entry[0]);

  return wholeDeviceScreen(deviceModeLayout([...byName.keys()], hardKeys), wanted);

}

/**
 * **The commands a whole catalogue device's own screen may show**, read from its names alone: the device laid out by
 * `hardKeys` over every name of its codeset and its codes held as pulses, `deviceModeLayout`, with no code judged. The
 * screen `catalogueScreenCommands` answers is this one with the commands whose code does not compose left out,
 * `carriedLayout`, so every command that one shows is here, and no command here is on a key. For a question that
 * needs no code read, such as which texts a build may draw, `shared/drawntexts.ts`, asked of documents whose
 * definitions a check has not judged yet. Refuses a device the catalogue does not hold, through the catalogue, and one
 * stating no codeset.
 */
export function catalogueScreenNames(
  archive: CatalogueSource,
  device: Parameters<typeof catalogueScreenCommands>[1],
  hardKeys: readonly HardKey[],
): string[] {

  const entry = archive.device(device.manufacturer, device.model);

  if (entry.codeset === undefined || entry.codeset === null) {
    throw new ComposeError(`${device.manufacturer} ${device.model} states no codeset`);
  }

  const byName = codesByName(archive.commands(entry.codeset), device.learned);
  // Laid out over every name, and what the person took away then dropped from the screen, as the composer drops it.
  const removed = new Set(device.removed);

  return deviceModeLayout([...byName.keys()], hardKeys).screen.filter((name) => !removed.has(name));

}

/**
 * The screen of a device laid out whole: the layout's screen, computed over every name of the codeset as the
 * compiler's is, with each name the device does not carry, `wanted`, left out, so the next takes its place. The one
 * reading of it, for the composer and for `catalogueScreenCommands`.
 */
function wholeDeviceScreen(layout: DeviceModeLayout, wanted: readonly string[]): string[] {
  return carriedLayout(layout, new Set(wanted)).screen;
}

/**
 * Exported for the Harmony 300 and 350's device composer, `families/harmony-300-350/devices.ts`, which stores only the
 * commands its keys bind, and takes them out of this plan rather than reading the
 * catalogue a second way: the same codes, blocks and power steps as a device composed whole.
 */
export function catalogueDevicePlan(c: Container, archive: CatalogueSource, request: CatalogueDeviceRequest): CatalogueDevicePlan {
  const { manufacturer, model, label } = request;
  const full = request.full === true;
  if (full && (request.commands !== undefined || request.labels !== undefined)) {
    throw new ComposeError('a whole device takes every command the catalogue holds, so no commands or labels are given');
  }
  if (!full && request.screen !== undefined) {
    throw new ComposeError('a screen is stated for a whole device, whose commands are every one the catalogue holds');
  }
  // The commands the person took away are gone from the codes before anything reads them, so no record, key or entry
  // is made for them; the layout alone is worked out over the codeset's every name, below, so a key that would have
  // sent one is left unbound rather than given the next command its key table prefers.
  const everyCode = catalogueCodes(archive, manufacturer, model, request.learned, request.stated);
  const codes = withoutTakenAway(everyCode, request.removed, `${manufacturer} ${model}`);
  const { entry, available, byName, driving, composable } = codes;
  // A person's tuning of a command, on every record built from it, by the catalogue's name of the command; a
  // command named that the device does not have or cannot send is refused before anything is decided.
  const { sending } = request;
  refuseUntunable(codes, sending, `${manufacturer} ${model}`);
  const tuned = <T extends TunableCommand>(name: string, one: T): T => codes.tuned(name, one, sending?.[name]);

  // Under `full`, every name whose code composes, in catalogue order; the layout is computed over all
  // of them, as the compiler's is, and a command left out leaves its place to the next.
  // The keys a whole device's commands go to are its family's, since the compiler binds the same names
  // differently per family; a configuration no family serves has no table to lay a whole device out by.
  const hardKeys = full ? familyOf(c)?.deviceModeKeys : undefined;
  if (full && hardKeys === undefined) throw new ComposeError(`no family states which command a key takes on arch ${c.architecture}`);
  const layout = hardKeys === undefined ? undefined : deviceModeLayout([...everyCode.byName.keys()], hardKeys);
  const leftOut = full ? [...byName].filter(([, keycode]) => !composable(keycode)).map(([name]) => name) : [];
  const wanted = full
    ? [...byName].filter(([, keycode]) => composable(keycode)).map(([name]) => name)
    : [...(request.commands ?? [])];
  if (wanted.length === 0) {
    throw new ComposeError(full ? `${manufacturer} ${model} has no command whose code composes`
      : 'a device needs commands, or full for every command');
  }
  const labels = request.labels ?? wanted;
  if (labels.length !== wanted.length) throw new ComposeError('one label per command, in the same order');
  const commands: ComposeCommand[] = wanted.map((name) => {
    const keycode = byName.get(name);
    if (keycode === undefined) {
      throw new ComposeError(`${manufacturer} ${model} has no command called ${name}. It has: `
        + [...byName.keys()].sort().join(', '));
    }
    // Under `full` every command repeats where its family has a held block and sends once where it
    // has none, the power commands included: Logitech's compile of the Harmony 650's starting setup
    // gives all 20 power commands of its seven devices the held block of their family, as it does every
    // other command. This once withheld it from every command named Power,
    // on the reasoning that a held toggle must not repeat, which no compile shows.
    if (full) return tuned(name, { stated: keycode });
    // Without `full` the first command is the one sent both ways, and it does not repeat.
    return tuned(name, { stated: keycode, held: name !== wanted[0] });
  });
  // The command sent both ways where the catalogue's power steps are not used.
  const powerIndex = full ? Math.max(0, wanted.indexOf('PowerToggle')) : 0;

  // The catalogue's power and delays. A statement no compile shows composed is refused.
  const statedPower = request.powerSteps === false ? undefined
    : catalogueDevicePower(driving, (name) => byName.get(name));
  // Each step with its blocks, and with the tuning of the command it sends: a power step is where an activity's start
  // sends that command, so a tuning reaches it as it reaches the command's own record.
  const power = statedPower === undefined ? undefined : tunedPower(codes, statedPower, sending);

  // The inputs' own commands, appended after the screen's and named the way the rules name them, so
  // `composeDeviceInputs` finds each by name; one already asked for is not composed twice.
  //
  // **A send an input holds for a time is a command of its own after them**, the long press version of its code with no
  // held block and no lead in, as a power step held for a time is built: Logitech's compiles of a Philips television
  // whose inputs are picked from its own menu, on a Harmony 700 and on a Harmony One, send its DirectionUp held for two
  // seconds as a record of its own, nineteen frames, beside the record its key sends. Its count, its hold and its lead in
  // are a person's where tuned, as a power step's are, `stepSending`.
  const plan = request.inputs === true ? inputPlan(driving, { heldSends: true }) : undefined;
  const commandNames: string[] = [...wanted];
  const inputCommands: ComposeCommand[] = [];
  const held = new Map<string, number>();
  if (plan !== undefined) {
    const catalogueNames = [...byName.keys()];
    const sends = [...plan.states, ...(plan.input === undefined ? [] : [plan.input])]
      .flatMap((one) => one.transitions.flatMap((t) => t.steps.flatMap((s) => (s.kind === 'send' ? [s] : []))));
    const sent = new Set(sends.filter((one) => one.holdMs === undefined).map((one) => one.command));
    for (const name of sent) {
      try {
        commandIndex(commandNames, name);
        continue;
      } catch (error) {
        if (!(error instanceof ComposeError)) throw error;
      }
      const spelt = catalogueNames[commandIndex(catalogueNames, name)] as string;
      const keycode = byName.get(spelt) as string;
      if (!composable(keycode)) throw new ComposeError(`the inputs send ${name}, whose code does not compose`);
      commandNames.push(name);
      // Tuned by the catalogue's spelling of the name, which is what a person's tuning is keyed by.
      inputCommands.push(tuned(spelt, { stated: keycode }));
    }
    for (const one of sends) {
      if (one.holdMs === undefined || held.has(heldSendKey(one.command, one.holdMs))) continue;
      const spelt = catalogueNames[commandIndex(catalogueNames, one.command)] as string;
      const keycode = byName.get(spelt) as string;
      if (!composable(keycode)) throw new ComposeError(`the inputs hold ${one.command}, whose code does not compose`);
      held.set(heldSendKey(one.command, one.holdMs), commands.length + inputCommands.length);
      commandNames.push(one.command);
      inputCommands.push(codes.tuned(spelt, { stated: keycode, holdMs: one.holdMs }, stepSending(sending?.[spelt])));
    }
  }

  const powerOnDelay = request.powerOnDelay ?? power?.powerOnDelay;
  const interDeviceDelay = request.interDeviceDelay ?? power?.interDeviceDelay;
  // Whether the delay between devices is the person's, which a family may build where it builds the catalogue's not at
  // all, `ComposeDevice.interDeviceDelayStated`: the value itself is already the person's over the catalogue's here.
  const delayStated = request.stated?.timing?.interDeviceDelay !== undefined;
  return {
    entry, available, driving, wanted, labels, commandNames, held, leftOut, layout, power, plan,
    device: {
      label, commands: [...commands, ...inputCommands], power: powerIndex,
      // A device with no power has no power variable, `ComposeDevice.noPower`, and so no steps.
      ...(power === undefined ? {} : power.type === 'none' ? { noPower: true } : {
        powerOn: power.powerOn, powerOff: power.powerOff, interKeyDelay: power.interKeyDelay,
      }),
      ...(powerOnDelay === undefined ? {} : { powerOnDelay }),
      ...(interDeviceDelay === undefined ? {} : { interDeviceDelay }),
      ...(delayStated ? { interDeviceDelayStated: true } : {}),
      ...(request.number === undefined ? {} : { number: request.number }),
      ...(request.alwaysOn === true ? { alwaysOn: true } : {}),
    },
  };
}

/**
 * Compose one catalogue device onto `c`, unstamped. This is `compose-device.ts` without the command
 * line, step for step: the commands, the power, the inputs, the device, its inputs, the off lists, the
 * screen. A refusal is a `ComposeError` naming why.
 */
export function composeCatalogueDevice(
  c: Container, archive: CatalogueSource, request: CatalogueDeviceRequest, delays?: DelayDefaults,
): ComposedCatalogueDevice {
  const { label } = request;
  const planned = catalogueDevicePlan(c, archive, request);
  const { entry, available, driving, wanted, labels, commandNames, leftOut, layout, power, plan } = planned;
  const device = composeDevice(c, planned.device, delays ?? choicesOf(c).delays);
  let current = parse(device.bytes);
  // The inputs before the power variable joins the off lists, the input composer's own test's order:
  // its variables go in at `narrow`, below which the power variable already sits.
  const inputs = plan === undefined ? undefined
    : composeDeviceInputs(current, {
      device,
      label,
      commandNames,
      held: planned.held,
      driving,
    });
  if (inputs !== undefined) current = parse(inputs.bytes);
  // A device with no power to switch has no variable to join to the off lists, and an always on device is switched
  // off by none of them.
  const offLists = request.powerOff !== false && request.alwaysOn !== true;
  const joined = !offLists || device.variable === undefined ? undefined : joinPowerOff(current, device.variable);
  if (joined !== undefined) current = parse(joined.bytes);

  // A pad for a power command performs the power action where that action is the command alone, rather than the
  // ordinary press: the reason a long press version exists is that the press is not enough for this device.
  // **Logitech's device mode does not**: it sends the plain press and none of the power transition's
  // records, on all thirteen devices compared. Kept as a choice of ours and named there, for the
  // catalogue's power alone, `padPower`.
  const padList = (k: number): number => commandList(wanted[k] as string, k, padPower(power, request), device);
  const listOfName = (name: string): number | undefined => {
    const k = wanted.indexOf(name);
    return k < 0 ? undefined : padList(k);
  };
  // A whole device laid out holding only what it carries, `carriedLayout`, the rule a family's maps answer a device's
  // default map by too. Its keys and its screen hold only the names `wanted` holds, each of which has a list, so the
  // casts hold.
  const whole = layout === undefined ? undefined : carriedLayout(layout, new Set(wanted));
  // A screen a person stated is laid out in their order, each entry by the command's own list, in place of the layout's,
  // and an entry opening a subscreen by the subscreen's entries, laid out alike.
  const statedRows = (entries: readonly CatalogueScreenEntry[]): ComposeScreenRow[] => entries.map((entry) => {
    if ('subscreen' in entry) {
      return {
        label: entry.subscreen,
        subscreen: statedRows(entry.screen),
        ...(entry.colour === undefined ? {} : { colour: entry.colour }),
      };
    }
    const list = listOfName(entry.command);
    if (list === undefined) {
      throw new ComposeError(leftOut.includes(entry.command)
        ? `the screen shows ${entry.command}, whose code does not compose`
        : `the screen shows ${entry.command}, which ${label} is not composed with`);
    }
    return { label: entry.label ?? entry.command, list };
  });
  const stated = request.screen === undefined ? undefined : statedRows(request.screen);
  const layoutRows = whole === undefined
    ? labels.map((name, k) => ({ label: name, list: padList(k) }))
    : whole.screen.map((name) => ({ label: name, list: listOfName(name) as number }));
  const rows = stated ?? layoutRows;
  const keyLists = new Map<number, number>();
  for (const [scan, name] of whole?.keys ?? []) keyLists.set(scan, listOfName(name) as number);
  const screen = composeDeviceScreen(current, label, rows, {
    ...(request.iconLike === undefined ? {} : { iconLike: request.iconLike }),
    ...(request.keysLike === undefined ? {} : { keysLike: request.keysLike }),
    ...(layout === undefined ? {} : { compiled: { title: request.title ?? label, keys: keyLists } }),
  });

  return {
    bytes: screen.bytes,
    request,
    catalogue: { manufacturer: entry.manufacturer, model: entry.model ?? request.model, commands: available.length },
    commandNames,
    onScreen: wanted.length,
    leftOut,
    ...(power === undefined ? {} : { power }),
    device,
    ...(inputs === undefined ? {} : { inputs }),
    ...(joined === undefined ? {} : { joined }),
    screen,
    ...(stated === undefined ? {} : { layoutScreen: layoutRows }),
  };
}

/**
 * The list a composed command's pad and key run: the power action where that action is this command alone and the
 * device has one, and the command's own list otherwise, `k` being its place among the commands composed, which is its
 * list's among the device's, `composeDevice`. One rule for the device's own map and screen, and for whatever else
 * names the command, `composedCommandList`.
 *
 * **Alone, because an action of several commands is not what the pad is named for.** The Samsung BD-D5100 switches
 * off with Play and then PowerToggle: running that action from the PowerToggle pad would send Play first, so the pad
 * could switch the player off and never on, where Logitech's compile sends PowerToggle alone. The action is kept where
 * it holds nothing but this command, which is where its long press version or its repeats are what the pad needs.
 */
function commandList(name: string, k: number, power: CataloguePower | undefined, device: ComposedDevice): number {

  const alone = (commands: readonly string[]) => commands.length > 0 && commands.every((one) => one === name);

  if (power !== undefined && alone(power.onCommands) && device.powerSteps?.on !== undefined) return device.powerSteps.on;
  if (power !== undefined && alone(power.offCommands) && device.powerSteps?.off !== undefined) return device.powerSteps.off;

  return device.lists[k] as number;

}

/**
 * The list a key runs to send the catalogue command `name` of a device composed here, by the same rule its own device
 * mode binds it by, `commandList`; undefined where the composition holds no command of that name. The list is numbered
 * as the device was composed, so a caller that composed more since checks it still sends this device's codes.
 */
export function composedCommandList(composed: ComposedCatalogueDevice, name: string): number | undefined {
  const k = composed.commandNames.indexOf(name);
  return k < 0 ? undefined : commandList(name, k, padPower(composed.power, composed.request), composed.device);
}

/**
 * **The power whose action a pad of a power command runs**: the catalogue's, and none where a document states the
 * device's power steps, `StatedDriving.power`, or the device is kept on the codes a configuration stored, whose steps
 * are that configuration's, `CODE_FROM_A_CONFIGURATION`. A step a person adds to switching a device, a second command
 * after the power on, is how an activity switches it and not what the command's own pad sends: Logitech's compiles of
 * two Harmony 700s whose devices are switched on by their power command and one more each send that command alone on
 * its pad and on an activity's entry naming it, and running the action there would send both. So where the steps are
 * stated, every pad sends its own command, as Logitech's device mode does everywhere.
 */
function padPower(power: CataloguePower | undefined, request: CatalogueDeviceRequest): CataloguePower | undefined {
  const steps = request.stated?.power;
  const statesSteps = steps !== undefined && (steps.on !== undefined || steps.off !== undefined || steps.toggle !== undefined);

  return statesSteps || request.manufacturer === CODE_FROM_A_CONFIGURATION ? undefined : power;
}

/** Options for several devices at once. */
export interface ComposeCatalogueDevicesOptions {
  /**
   * The most devices the model holds, `maxDevices` in `packages/usb`'s model table, eight on a Harmony
   * 650. Absent means no bound, which is what a calibration composing onto a full compile needs.
   */
  readonly maxDevices?: number;
  /** The delays a device starts with where neither the request nor the catalogue states one; the family's. */
  readonly delays?: DelayDefaults;
}

/**
 * Compose several catalogue devices onto `c` in the order given, each on the reparsed result of the
 * one before, unstamped; then read every device's variables back in the final numbering.
 *
 * Refused before anything is composed: more devices than the model holds, and two devices with one
 * label, whose state variables would carry one name and whose device list rows could not be told
 * apart.
 */
export function composeCatalogueDevices(
  c: Container, archive: CatalogueSource, requests: readonly CatalogueDeviceRequest[],
  options: ComposeCatalogueDevicesOptions = {},
): ComposedCatalogueDevices {
  if (requests.length === 0) throw new ComposeError('no device to compose');
  const existing = devices(c);
  const labels = new Set(existing.flatMap((one) => (one.name === undefined ? [] : [one.name])));
  for (const request of requests) {
    if (labels.has(request.label)) {
      throw new ComposeError(`a device called ${request.label} is already here or earlier in the list`);
    }
    labels.add(request.label);
  }
  if (options.maxDevices !== undefined && existing.length + requests.length > options.maxDevices) {
    throw new ComposeError(`${existing.length} devices and ${requests.length} more is `
      + `${existing.length + requests.length}, and this model holds ${options.maxDevices}`);
  }
  let current = c;
  const composed: ComposedCatalogueDevice[] = [];
  for (const [k, request] of requests.entries()) {
    // A refusal past the first device is about the configuration the earlier ones left, the variable
    // ceiling above all: a write names its variable in seven bits, so 128 is the last a configuration
    // can hold, and Logitech's own eight device compiles already reach 124. So the refusal says which
    // device it was and how many came before, since the same device alone would compose.
    let one: ComposedCatalogueDevice;
    try {
      one = composeCatalogueDevice(current, archive, request, options.delays);
    } catch (error) {
      if (!(error instanceof ComposeError) || k === 0) throw error;
      throw new ComposeError(`${request.label}, after ${k} composed in this run: ${error.message}`);
    }
    composed.push(one);
    current = parse(one.bytes);
  }
  return { bytes: current.blob, devices: composed, variables: finalVariables(current, composed) };
}

/** A device the configuration already holds, by its label, and the catalogue entry it is. */
export interface DonorDeviceRequest {
  readonly label: string;
  readonly manufacturer: string;
  readonly model: string;
}

/** The label the commands are composed under in the scratch copy, which is thrown away. */
const SCRATCH_LABEL = 'Scratch';

/** A record's three blocks as their words, `-` for a null pointer: what two records sending one code share. */
function recordWords(c: Container, address: number): string {
  return irHeaderPointers(c, address).slice(0, 3)
    .map((pointer) => (pointer === 0 ? '-' : (irBlockWords(c, pointer) ?? []).join(','))).join('|');
}

/**
 * The inputs of a device the configuration already holds, composed onto it: what a Logitech compile with
 * no activities leaves out, since its compiler writes a device's input variables only for an activity
 * that puts the device on an input, as with the Harmony One donor's LG and Denon.
 *
 * `composeDeviceInputs` asks for the device's send list per command it sends. A compile names none of its
 * commands, so each is found by its code: the command composed from the catalogue into a scratch copy, its
 * record's three blocks matched word for word against the device's own group, and the one list that sends
 * that record and nothing else but its quantity taken as the command's. **That rests on the records being
 * the catalogue's**, as measured: 418 of 418 records of seven devices identical to one of
 * Logitech's; and it is refused rather than guessed where a command's code is in no record of the group,
 * or where no single list sends it. Two records with one code, the LG's `Home` twice, send the same code,
 * so the first is taken. **A send list is the family's**, `Family.sends`, and so is matching one,
 * `SendShape.donorSendList`: the send and its quantity alone on the Harmony One, the only family this has been
 * run on. The Harmony 600, 650 and 700's send opens with a prelude of three lists, which nothing matches, so their
 * family states no matcher and is refused up front.
 *
 * `undefined` for a device whose catalogue entry states no variable to compose, and for one that already
 * has an input variable here.
 */
export function composeDonorDeviceInputs(
  c: Container, archive: CatalogueSource, request: DonorDeviceRequest,
): ComposedInputs | undefined {
  const matchSend = sendsOf(c).donorSendList;
  if (matchSend === undefined) throw new ComposeError('a donor device\'s inputs are composed where a send is the send and its quantity alone, the Harmony One\'s');
  const own = devices(c).find((one) => one.name === request.label);
  if (own?.group === undefined) throw new ComposeError(`no device called ${request.label} with codes here`);
  if (deviceVariables(c).some((one) => one.device === request.label && one.property === 'Input')) return undefined;
  const driving = archive.driving(request.manufacturer, request.model);
  const plan = inputPlan(driving);
  const variables = [...plan.states, ...(plan.input === undefined ? [] : [plan.input])];
  if (variables.length === 0) return undefined;
  const sent = [...new Set(variables.flatMap((one) => one.transitions.flatMap((t) => t.steps.flatMap((s) => (s.kind === 'send' ? [s.command] : [])))))];
  const power = deviceVariables(c).find((one) => one.device === request.label && one.property === 'Power')?.index;
  if (power === undefined) throw new ComposeError(`${request.label} has no power variable to compose inputs beside`);

  // The commands sent, composed into a scratch copy for their records and nothing else, by the names the
  // catalogue spells them, which the rules may spell in another case. Behind one other command, since a
  // device composed without `full` sends its first command both ways and gives it no held block, where
  // every input command of a compile is a command like any other and repeats while held.
  const entry = archive.device(request.manufacturer, request.model);
  const catalogueNames = entry.codeset === undefined || entry.codeset === null ? []
    : [...new Set(archive.commands(entry.codeset).map((one) => one.name))];
  const spelt = sent.map((name) => catalogueNames[commandIndex(catalogueNames, name)]!);
  const lead = catalogueNames.find((name) => !spelt.includes(name));
  if (lead === undefined) throw new ComposeError(`${request.label}'s catalogue entry holds no command but the ones its inputs send`);
  const scratch = composeCatalogueDevice(c, archive, {
    manufacturer: request.manufacturer, model: request.model, label: SCRATCH_LABEL,
    commands: [lead, ...spelt], powerSteps: false, powerOff: false,
  });
  const composed = parse(scratch.bytes);
  const scratchGroup = devices(composed).find((one) => one.name === SCRATCH_LABEL)?.group;
  const theirs = irGroups(c)?.[own.group]?.addresses.map((address) => recordWords(c, address)) ?? [];
  const mine = scratchGroup === undefined ? [] : irGroups(composed)?.[scratchGroup]?.addresses ?? [];
  const lists = c.actionLists() ?? [];
  // Each command's record in the device's own group, which is in its compiler's order and not the commands'.
  const records = sent.map((name) => {
    const k = commandIndex(scratch.commandNames, spelt[sent.indexOf(name)]!);
    const record = mine[k] === undefined ? -1 : theirs.indexOf(recordWords(composed, mine[k]!));
    if (record < 0) throw new ComposeError(`${request.label} holds no record with the catalogue's code for ${name}`);
    return record;
  });
  const listOf = sent.map((name, k) => {
    const operand = (own.group! << 8) | records[k]!;
    const sending = matchSend(lists, operand);
    if (sending.length !== 1) throw new ComposeError(`${sending.length} lists of ${request.label} send its ${name} alone, where one is wanted`);
    return sending[0]!;
  });
  const device: ComposedDevice = { bytes: c.blob, group: own.group, lists: listOf, variable: power };
  // The records go with the commands: the input composer writes its own send lists, and without them it would
  // take a command's place among `sent` for its record.
  return composeDeviceInputs(c, { device, label: request.label, commandNames: sent, records, driving });
}

/** A delay variable's name: its property, the device's identifier, and its number of values. */
const DELAY_VARIABLE = /^(PowerOnDelay|InterDeviceDelay)_(\d+)_\d+$/;

/**
 * Every composed device's variables in `c`'s numbering, by name: the power variable named
 * `<label>_Power_2`, the inputs `<label>_<property>_<n>`, the delays `<property>_<identifier>_65278`.
 * The power variable is checked against what `composeDevice` returned, since it sits below `narrow` and
 * nothing composed after it moves it; a disagreement means that reading is wrong and is refused.
 */
function finalVariables(c: Container, composed: readonly ComposedCatalogueDevice[]): FinalDeviceVariables[] {
  const all = stateVariables(c);
  return composed.map((one) => {
    const label = one.request.label;
    const named = nameOfLabel(label);
    const identifier = one.device.delay?.identifier;
    const byName = new Map<string, number>();
    for (const variable of all) {
      const name = variable.name;
      const delay = DELAY_VARIABLE.exec(name);
      // `<label>_<property>_<values>` with a property of no underscore, so that a composed `Panasonic`
      // does not claim an existing `Panasonic_TV_Power_2`.
      const rest = name.startsWith(`${named}_`) ? name.slice(named.length + 1) : undefined;
      const mine = (rest !== undefined && /^[^_]+_\d+$/.test(rest))
        || (delay !== null && identifier !== undefined && Number(delay[2]) === identifier);
      if (mine) byName.set(name, variable.index);
    }
    const power = byName.get(`${named}_Power_2`);
    if (power !== one.device.variable) {
      throw new ComposeError(`${label}'s power variable reads back as ${power}, not ${one.device.variable}`);
    }
    const find = (property: string): number | undefined =>
      [...byName].find(([name]) => name.startsWith(`${property}_${identifier}_`))?.[1];
    const powerOnDelay = identifier === undefined ? undefined : find('PowerOnDelay');
    const interDeviceDelay = identifier === undefined ? undefined : find('InterDeviceDelay');
    return {
      label,
      ...(identifier === undefined ? {} : { identifier }),
      ...(power === undefined ? {} : { power }),
      ...(powerOnDelay === undefined ? {} : { powerOnDelay }),
      ...(interDeviceDelay === undefined ? {} : { interDeviceDelay }),
      byName,
    };
  });
}
