/**
 * The Harmony 300 and 350's one activity, Watch TV, composed onto a configuration: the
 * no screen family's own composer, since nothing of the screen families' activity carries over. There is no
 * activity record, no activity map, no menu row and no screen; **the activity is one list bound to Watch TV's
 * press**, tag `0x86` in entry 0, the key table every press falls through to,
 * `reference/architectures/harmony-300-350/memory.md` "The activity".
 *
 * **What the list does, in the order Logitech's compiler writes it**, each step measured on its compiles:
 *
 * 1. **Each device's power, flipped**, in the order the metadata archive lists the devices, which is the account's,
 *    or in the order a request gives them, `NoScreenActivityRequest.inGivenOrder`, where it knows the account's better.
 *    A device switched on and off by one toggle code sends that code's list and then waits its power on delay as
 *    one `0x7C`; any other device has its power variable flipped, through two lists of the activity's own: the byte
 *    register loaded with 0, then a two armed compare of the register with the variable writing 1 where they are
 *    equal and 0 where not. **So the activity switches a device that is already on off**, and a toggle device the
 *    other way from where it is: it never asks the device's real state. That is Logitech's behaviour, and it is
 *    reproduced rather than redesigned; the manual's advice to use the 350 as the only remote is about exactly this.
 * 2. **The activity's flag**, `ActivityPowerState_2`, flipped the same way: two values, no transitions.
 * 3. **The inputs, on the way on only**: the register loaded with 1 and a one armed compare with the flag, whose arm
 *    runs where the flag is now 1. The arm is the one input write itself, a list of the writes where there are
 *    several, in the same device order, or the null instruction where there are none.
 * 4. **The channel device's map selected**, the map that device's key selects, both ways.
 *
 * **Every list of it is the activity's own copy.** The register and compare pair a device's power key runs is not
 * shared with the activity, though its bytes are the same; only a toggle device's send list is, since it is the
 * device's. The wait after a toggle device is the device's power on delay as one `0x7C`, where the device's own on
 * list splits a delay past ten seconds into waits of ten, so a delay is stated twice and an edit of it must reach
 * both, which `edit.ts`'s `setPowerOnDelay` does through the family, `delay.ts`.
 *
 * **The inputs are the activity's too**: a device's input variable exists only where the activity puts the device
 * on an input. One composed here has one value per input the catalogue lists, each going from any value to its own
 * through a send list of its own, sending the input command's one block copy, the copy the favourite channels' digits
 * send too, appended to the device's group, and waiting a tenth, where the screen families' inputs send the whole
 * record and wait the input delay, `inputs.ts`. **The value written is the chosen input's place in the catalogue's
 * list**: the numbering is measured, 19 of 19 on the Denon, but every gate of every compile read writes 0, so no
 * compile shows a write of another value; the composer writes the place, which on the test setup is 0 as well. A device whose every input sets
 * catalogue states and sends nothing itself, the LG OLED of the test setup, gets a variable of one value and no
 * transitions, and the activity writes 0 to it: **nothing is sent for that input**, which is what Logitech's compile
 * does; so does a device with one input reached by sending nothing, the television of the factory Harmony 350's
 * compile. A device kept on the codes a remote stored holds an input's copy as its code, a record with no held block,
 * which is carried as it stands rather than copied again.
 *
 * **An input of several steps** runs a list of its own, `inputStepsList`: per send a call of the send list of that
 * command's copy, one list per record shared by every input of the device that sends it, and per pause a bare `0x7C`
 * on the device's group, in the catalogue's order; **a command held for a time** is sent as its long press version,
 * the frames that start inside the hold in one block with no held block, as a power step held for a time is built.
 * Logitech's compile of a Philips television's five such inputs, Source, a pause of 300 ms, DirectionUp held for two
 * seconds, DirectionDown as often as the input is rows down and OK, holds exactly that, word for word. Every other
 * shape is refused with its reason, `inputShape`, since no compile shows it: inputs reached by stepping from one to
 * the next, inputs mixing codes and states, an input sending nothing beside others that send, one code held for a
 * time on its own.
 *
 * **Replacing what is there.** Every compile of the family holds an activity, the factory's included, but one whose
 * record's one activity gave its only device a display role and no other, which holds none, `noscreenactivity.test.ts`,
 * so the composer replaces one where it is there: Watch TV's binding is pointed at the new list in place, the flag is reused, and the old
 * lists are left unreferenced, as Logitech's compile of the test setup leaves fifty of its own. A device the activity puts on an input and
 * which holds an input variable already is refused, since replacing a variable is a removal step nobody has built;
 * an old input variable the new activity does not write stays, and nothing writes it. **On a configuration with no
 * activity**, the empty one a build from nothing starts from, Watch TV's press is bound
 * in the key table and the flag is created, as every input variable already was: `flag.reused` says which happened.
 *
 * **What it rests on**, `packages/config/test/families/harmony-300-350/noscreenactivity.test.ts`: the test setup's activity composed onto
 * Logitech's compile of three devices for the bench Harmony 350, after our LG TV and Denon, held part by part
 * against Logitech's compile of the whole test setup; each of seven compiles of the current generation,
 * six for a Harmony 350 and one for a Harmony 300, given its own activity's devices again and compared with what
 * Logitech wrote; and a Philips television's inputs of several steps composed onto Logitech's compile of the record it
 * came from, held against the compile of the same record once its Watch TV held them.
 */
import type { ComposeLearned } from '../../shared/infrared.ts';
import type { CatalogueSource } from '../../catalogue/catalogue.ts';
import { ArchiveError } from '../../catalogue/archive.ts';
import type { DeviceDriving, DeviceTiming } from '../../catalogue/driving.ts';
import { catalogueDevicePlan, type CommandSending, drivingStated } from '../../compose/composecatalogue.ts';
import type { BuildRefusal, Recipe } from '../../recipe/recipe.ts';
import { type Container, type Instruction, parse } from '../../container/gspm.ts';
import {
  commandIndex,
  encodeStateRecord,
  FROM_ANY,
  inputPlan,
  type PlannedStep,
  type PlannedVariable,
} from '../../compose/inputs.ts';
import {
  DEVICE_QUANTITY, DEVICE_QUANTITY_DEFAULT, deviceVariables, devices, infraredCodesPerList, INPUT_PROPERTY, POWER_PROPERTY,
  SELECT_BINDING_SET, SELECT_BINDING_SET_MASK, stateVariables,
} from '../../inventory/inventory.ts';
import { metadataArchive } from '../../container/metadata.ts';
import { ACTION_LIST_INDEX_OPCODE, stateRecords, taggedListExtent } from '../../container/sections.ts';
import { appendActionLists, appendNarrowStateVariable, ComposeError, nameOfLabel, restamped } from '../../shared/core.ts';
import { irGroups } from '../../infrared/ir.ts';
import { notBuilt } from '../../support/contract.ts';
import { appendCopyRecord, copyIndex, oneBlockCopy, recordAsCopy } from '../../compose/sequence.ts';
import { composeIrGroup } from '../../shared/infrared.ts';
import {
  type ActivityStepWrite, activityList, type Body, bodyOf, type ConditionArm, conditionList, flipList, gateList,
  inputStepsList, type InputStepWrite, type ListKind, NO_SCREEN_LIST_KINDS, sendList, writesList,
} from './lists.ts';
import type { OwnActivity, OwnActivityUnread } from '../family.ts';
import {
  arraysStart, assertNoVariablesOutsideLists, highestEnd, keyMaps, listExtents, mapOfGroup, PRESS, withMapEntries,
} from './devices.ts';

/** Watch TV's scan code, the only key either model's face gives an activity, `reference/remotes/harmony-350/keys.md`. */
export const WATCH_TV_SCAN = 6;

/** The activity's flag as the name tree names it: its property word and its two values. */
export const ACTIVITY_FLAG = 'ActivityPowerState_2';

/**
 * The key delay, in milliseconds, of the one device whose input sends were measured against its catalogue entry:
 * the Denon of the test setup, whose input delay is ten times it, waits one tenth after an input's code, where the
 * screen families' compiles wait the input delay. The input sends of four other compiles wait a tenth too, of
 * devices whose catalogue entries are not identified, `noscreenactivity.test.ts`. Whether the tenth is the key delay
 * or a constant no compile tells apart, so a device with another key delay is refused rather than given either.
 */
const MEASURED_KEY_DELAY_MS = 100;

/** One device of the activity: its setup name, and the input the activity puts it on, by the catalogue's name. */
export interface NoScreenActivityDevice {
  /** The setup's name, which the metadata archive states and the name tree spells with underscores. */
  readonly name: string;
  /** The catalogue's name of the input, `HDMI 1`; none where the activity leaves the device's input alone. */
  readonly input?: string;
  /** The catalogue entry, needed where an input is given, since the inputs are the catalogue's. */
  readonly manufacturer?: string;
  readonly model?: string;
  /**
   * How the device's commands are sent where a person tuned them, by command name, `CatalogueDeviceRequest.sending`:
   * this family builds the count and a held key's wait and pace, `NO_SCREEN_SENDING`, handed to every plan of the
   * device's records so a copy made of a command carries the count and the first block's length its own record does.
   * R89.
   */
  readonly sending?: Readonly<Record<string, CommandSending>>;
  /** The device's codes held as pulses, by command name, `CatalogueDeviceRequest.learned`, handed to every plan of its records. */
  readonly learned?: Readonly<Record<string, ComposeLearned>>;
  /**
   * The device's delays and repeat count a person states, over the catalogue's, `StatedDriving.timing`, handed to every
   * plan of its records, so an input's copy carries the count its own record does and its send the key delay stated.
   *
   * @privateRemarks
   * R16; R17.
   */
  readonly timing?: Partial<DeviceTiming>;
  /**
   * **Its input sent on every start**, `RecipeDevice.alwaysSendInput`: what Watch TV does already for an input of a code
   * of its own, every value going from any value to its own, so nothing changes; an input that sets the device's states,
   * which this family sends nothing for, is not built.
   *
   * @privateRemarks
   * R95.
   */
  readonly alwaysSendInput?: true;
}

export interface NoScreenActivityRequest {
  /** The activity's devices, in any order: the list puts them in the metadata archive's, unless `inGivenOrder`. */
  readonly devices: readonly NoScreenActivityDevice[];
  /**
   * **The list takes `devices` in the order given**, the account's as the caller knows it, rather than the metadata
   * archive's. A build from a setup gives it: there the archive lists the devices in the order they were composed in,
   * which departs from the setup's where a device waits for the one whose volume it sends, so a television chosen from
   * the catalogue that a box takes its volume from was switched first though the setup lists the box first.
   */
  readonly inGivenOrder?: true;
  /** The device whose map the activity ends in, the setup's `ChannelChanging` role; one of `devices`. */
  readonly channel: string;
}

/** How one device's power is flipped: its toggle's send list and wait, or its power variable. */
export type ActivityPowerStep =
  | { readonly kind: 'toggle'; readonly device: string; readonly send: number; readonly wait: number }
  | { readonly kind: 'variable'; readonly device: string; readonly variable: number };

export interface ComposedNoScreenActivity {
  readonly bytes: Uint8Array;
  /** The list Watch TV's press runs. */
  readonly list: number;
  /** The list Watch TV ran before, where the configuration had an activity, now unreferenced. */
  readonly replaced?: number;
  /** The power steps in the list's order. */
  readonly power: readonly ActivityPowerStep[];
  /** The flag's variable, and whether it was there already. */
  readonly flag: { readonly variable: number; readonly reused: boolean };
  /** Each input written, in the list's order: the device, its variable, how many values it has, the value. */
  readonly inputs: readonly { readonly device: string; readonly variable: number; readonly values: number; readonly value: number }[];
  /** The map selected at the end, the channel device's. */
  readonly map: number;
  /** How many action lists and infrared records were added. */
  readonly listsAdded: number;
  readonly recordsAdded: number;
}

/** One step of an input as this family sends it: a command, held for a time where the catalogue says so, or a pause. */
type InputStep =
  | { readonly kind: 'send'; readonly command: string; readonly holdMs?: number }
  | { readonly kind: 'wait'; readonly tenths: number };

/** One send of an input as the composer keys its record: the command, and the hold where there is one. */
function sendKey(step: InputStep & { kind: 'send' }): string {
  return step.holdMs === undefined ? step.command : `${step.command} held ${step.holdMs} ms`;
}

/** What the catalogue makes of a device's input on this family, decided before any byte moves. */
type InputPlan =
  /**
   * Every input sends codes of its own: a variable of one value per input, each going from any value to its own by
   * its `moves`, one code or several steps.
   */
  | { readonly kind: 'sends'; readonly value: number; readonly values: number; readonly moves: readonly (readonly InputStep[])[] }
  /** Every input only sets catalogue states: a variable of one value and no transitions, written 0. */
  | { readonly kind: 'states' };

/**
 * A device's input as this family compiles it, or a refusal naming the shape no compile shows. The catalogue's own
 * reading is `inputPlan`, the screen families'; what differs here is what becomes of it, the module comment.
 */
function inputOf(c: Container, archive: CatalogueSource, device: NoScreenActivityDevice): InputPlan {
  if (device.manufacturer === undefined || device.model === undefined) {
    throw new ComposeError(`${device.name} is put on an input, so its catalogue entry is needed`);
  }
  const planned = catalogueDevicePlan(c, archive, {
    manufacturer: device.manufacturer, model: device.model, label: device.name, full: true,
    ...(device.sending === undefined ? {} : { sending: device.sending }),
    ...(device.learned === undefined ? {} : { learned: device.learned }),
    ...(device.timing === undefined ? {} : { stated: { timing: device.timing } }),
  });
  // The family's own plan of the inputs, which holds a send kept going for a time where the shared one refuses it: a
  // whole device is given every command the catalogue holds, so the inputs' commands are among them already.
  const input = inputPlan(planned.driving, { heldSends: true }).input;
  const shape = inputShape(`${device.manufacturer} ${device.model}`, device.input!, planned.driving, input);
  // An input that sets the device's states sends nothing on this family, so it cannot be sent every time; one of a code
  // of its own needs nothing more, Watch TV sending it on every start already.
  if (shape.kind === 'states' && device.alwaysSendInput === true) {
    notBuilt(`composeNoScreenActivity for ${device.name}'s input ${device.input!} sent every time, which sets the device's states`, 95);
  }
  if (shape.kind === 'sends') {
    const unmeasured = keyDelayRefusal(device.name, planned.driving.timing.interKeyDelay);
    if (unmeasured !== undefined) throw new ComposeError(unmeasured);
  }
  return shape;
}

/**
 * **Which of the two shapes this family compiles a device's input in**, judged on what its definition drives,
 * `driving`, and the family's reading of its inputs, `input`, `inputPlan` asked for held sends: every input reached
 * from any other by codes of its own, one code or several with pauses between them and a code held for a time among
 * them, or every input setting states alone, one input reached by sending nothing among them. Any other shape is
 * refused, a ComposeError naming `entry` and the shape: inputs reached by stepping from one to the next, inputs that
 * set states beside sending codes, an input that sends nothing beside others that do, and one code held for a time on
 * its own, since how this family compiles them is not read, `reference/architectures/harmony-300-350/memory.md`, "The
 * activity". The one judgement of it, which the composer asks, `inputOf`, and the check before it, `noScreenInputRefusals`.
 */
function inputShape(
  entry: string,
  chosen: string,
  driving: DeviceDriving,
  input: PlannedVariable | undefined,
): InputPlan {

  // One input reached by sending nothing: the plan keeps no variable for it, where Logitech's compile gives a device
  // the activity puts on it one value and no transitions, as it gives a device whose inputs set states alone, and
  // writes 0 to it. Measured on a television of the factory Harmony 350's compile, `h350_config`.
  const listed = driving.inputs?.list ?? [];
  const reachedByNothing = listed.length === 1
    && listed[0]!.name === chosen
    && (listed[0]!.commands ?? []).length === 0
    && driving.inputs?.next === undefined;

  if (input === undefined && reachedByNothing) return { kind: 'states' };
  if (input === undefined) throw new ComposeError(`${entry} has no input to choose`);

  const value = input.values.indexOf(chosen);
  if (value < 0) throw new ComposeError(`${entry} has no input called ${chosen}; it has ${input.values.join(', ')}`);

  const steps = input.transitions.map((one) => one.steps);

  if (steps.length > 0 && steps.every((one) => one.length > 0 && one.every((step) => step.kind === 'write'))) return { kind: 'states' };

  const refused = sendsRefusal(entry, input);
  if (refused !== undefined) throw new ComposeError(refused);

  return {
    kind: 'sends',
    value,
    values: input.values.length,
    moves: steps.map((one) => one.map(inputStepOf)),
  };

}

/** A planned step of an input that `sendsRefusal` let through, a send or a pause, as the composer takes it. */
function inputStepOf(step: PlannedStep): InputStep {

  if (step.kind === 'wait') return { kind: 'wait', tenths: step.tenths };
  if (step.kind !== 'send') throw new ComposeError('an input that sets states is not sent as codes');

  return step.holdMs === undefined
    ? { kind: 'send', command: step.command }
    : { kind: 'send', command: step.command, holdMs: step.holdMs };

}

/**
 * **Why a device's inputs are not the codes this family sends for them**, or undefined where they are: every input
 * reached from whatever input the device was on, `FROM_ANY`, by sends and pauses alone, one send or several steps.
 * Measured on Logitech's compiles: one code an input, 50 values of five configurations; several, a Philips
 * television's five inputs of Source, a pause, DirectionUp held for two seconds, DirectionDown repeated and OK, one
 * configuration. What no compile shows is refused by its shape, in the words the check lists it with.
 */
function sendsRefusal(entry: string, input: PlannedVariable): string | undefined {

  const { transitions, values } = input;

  if (transitions.some((one) => one.from !== FROM_ANY)) {
    return `${entry}'s inputs are reached by stepping from one to the next, which no compile of this family shows`;
  }

  for (const one of transitions) {

    const name = values[one.to] ?? `${one.to}`;

    if (one.steps.length === 0) {
      return `${entry}'s input ${name} sends nothing where its other inputs send codes, which no compile of this family shows`;
    }

    if (one.steps.some((step) => step.kind === 'write')) {
      return `${entry}'s inputs mix codes and the device's states, input ${name} among them, which no compile of this family shows`;
    }

    const [only] = one.steps;
    if (one.steps.length === 1 && only!.kind === 'send' && only!.holdMs !== undefined) {
      return `${entry}'s input ${name} is one code held for a time, which no compile of this family shows`;
    }

    if (!one.steps.some((step) => step.kind === 'send')) {
      return `${entry}'s input ${name} only waits, which no compile of this family shows`;
    }

  }

  if (transitions.length !== values.length || transitions.some((one, k) => one.to !== k)) {
    return `${entry}'s inputs are not each reached by a move of its own, which no compile of this family shows`;
  }

  return undefined;

}

/**
 * **What a build from `recipe` refuses about a device an activity puts on an input**, in the words the activity's
 * composer refuses it with: inputs whose shape this family compiles in neither way, `inputShape`, or that the
 * catalogue's reading of inputs refuses itself, `inputPlan`, such as an input stating a start list. Judged on
 * `catalogue`'s definitions with the delays a person states over them, as the composer judges them, and said nothing
 * of where it is not given or does not hold the device, since the build refuses on the missing source first; nor of
 * an input the device does not list, which the check lists as an input unknown. Asked by `noScreenBuildRefusals`, which
 * the build asks before anything is composed, so such a document is refused by the check with the reason, and never
 * part way through the build.
 *
 * @privateRemarks
 * R15; R78.
 */
export function noScreenInputRefusals(recipe: Recipe, catalogue: CatalogueSource | undefined): BuildRefusal[] {

  if (catalogue === undefined) return [];

  const byName = new Map(recipe.devices.map((device) => [device.name, device]));

  return recipe.activities.flatMap((activity) => activity.devices.flatMap((used): BuildRefusal[] => {

    const device = byName.get(used.device);
    const at = device?.device.indexOf('/') ?? -1;
    if (used.input === undefined || device === undefined || at <= 0) return [];

    const manufacturer = device.device.slice(0, at);
    const model = device.device.slice(at + 1);

    let why: string | undefined;
    try {
      const stated = device.timing === undefined ? undefined : { timing: device.timing };
      const driving = drivingStated(catalogue.driving(manufacturer, model), stated);
      if (!(driving.inputs?.list ?? []).some((one) => one.name === used.input)) return [];
      inputShape(`${manufacturer} ${model}`, used.input, driving, inputPlan(driving, { heldSends: true }).input);
    } catch (error) {
      if (error instanceof ArchiveError) return [];
      if (!(error instanceof ComposeError)) throw error;
      why = error.message;
    }

    if (why === undefined) return [];

    return [{
      owner: { activity: activity.name },
      code: 'not-on-this-model',
      message: `activity ${activity.name} puts ${device.name} on an input, and a Harmony 300 or 350 cannot be given its inputs: ${why}`,
    }];

  }));

}

/** Whether every input of the device is codes of its own, sent from whatever input it was on: what Watch TV sends. */
function sendsItsInputs(input: PlannedVariable): boolean {
  return input.transitions.length > 0 && sendsRefusal('', input) === undefined;
}

/** Why a device whose inputs Watch TV sends cannot be given its key delay, `MEASURED_KEY_DELAY_MS`, or undefined. */
function keyDelayRefusal(name: string, interKeyDelay: number): string | undefined {
  return interKeyDelay === MEASURED_KEY_DELAY_MS ? undefined
    : `${name}'s key delay is ${interKeyDelay} ms, and an input's send is measured only on devices whose key delay is `
      + `${MEASURED_KEY_DELAY_MS} ms`;
}

/**
 * **What a build from `recipe` refuses about a key delay a person states**, in the words the activity's composer
 * refuses it with: a device Watch TV puts on an input by a code of its own, whose key delay stated is not the one its
 * input sends are measured at, `keyDelayRefusal`. Judged on `catalogue`'s inputs, and said nothing of where it is not
 * given or does not hold the device, since the build refuses on the missing source first; nor of a key delay the
 * catalogue states, which a build of that device refused before any person stated one. Asked by `noScreenBuildRefusals`,
 * which the build asks before anything is composed.
 *
 * @privateRemarks
 * R16; R78.
 */
export function noScreenKeyDelayRefusals(recipe: Recipe, catalogue: CatalogueSource | undefined): BuildRefusal[] {

  if (catalogue === undefined) return [];

  const onInputs = new Set(recipe.activities.flatMap((activity) => activity.devices
    .filter((one) => one.input !== undefined)
    .map((one) => one.device)));

  return recipe.devices.flatMap((device): BuildRefusal[] => {

    const stated = device.timing?.interKeyDelay;
    const at = device.device.indexOf('/');
    if (stated === undefined || !onInputs.has(device.name) || at <= 0) return [];

    let input: PlannedVariable | undefined;
    try {
      const driving = catalogue.driving(device.device.slice(0, at), device.device.slice(at + 1));
      input = inputPlan(drivingStated(driving, { timing: { interKeyDelay: stated } }), { heldSends: true }).input;
    } catch (error) {
      if (error instanceof ComposeError || error instanceof ArchiveError) return [];
      throw error;
    }

    const why = input === undefined || !sendsItsInputs(input) ? undefined : keyDelayRefusal(device.name, stated);

    return why === undefined ? [] : [{ owner: { device: device.name }, code: 'not-on-this-model', message: why }];

  });

}

/**
 * How a device's power is flipped, read off its power variable rather than the catalogue, so that a device of
 * Logitech's compile is read as one of ours is: a toggle where switching it off runs one list and switching it on
 * runs a list calling that one and then waiting, and the power variable otherwise.
 */
function powerStepOf(c: Container, name: string, group: number): ActivityPowerStep {
  const label = nameOfLabel(name);
  const variable = deviceVariables(c).find((one) => one.device === label && one.property === POWER_PROPERTY)?.index;
  if (variable === undefined) throw new ComposeError(`${name} has no power variable`);
  const record = stateRecords(c)?.[variable];
  const on = record?.values.find((one) => one.from === 0 && one.to === 1);
  const off = record?.values.find((one) => one.from === 1 && one.to === 0);
  if (on?.opcode !== ACTION_LIST_INDEX_OPCODE || off?.opcode !== ACTION_LIST_INDEX_OPCODE) {
    throw new ComposeError(`${name}'s power variable does not run a list each way`);
  }
  const onList = c.actionLists()?.[on.operand] ?? [];
  const waits = onList.slice(1);
  const toggles = onList[0]?.opcode === ACTION_LIST_INDEX_OPCODE && onList[0].operand === off.operand;
  if (!toggles) return { kind: 'variable', device: name, variable };
  if (waits.length === 0 || !waits.every((one) => one.opcode === DEVICE_QUANTITY && one.operand >> 8 === group)) {
    throw new ComposeError(`${name} is a toggle whose power on list is not its toggle and its waits, which no compile of this family shows`);
  }
  const wait = waits.reduce((sum, one) => sum + (one.operand & 0xff), 0);
  // One `0x7C`'s quantity is a byte: the 170 of the factory compile fits, a longer delay would not.
  if (wait > 0xff) throw new ComposeError(`${name}'s power on delay of ${wait} tenths does not fit one wait`);
  return { kind: 'toggle', device: name, send: off.operand, wait };
}

// The register loaded and a list called, and a flip, are `gateList` and `flipList` in `lists.ts`, since the device
// composer's power switch writes the same two, and the attribution reads both
// back through the same writers.

/**
 * Compose Watch TV onto a Harmony 300 or 350 configuration, replacing the one it holds. Unstamped steps, restamped
 * once at the end.
 */
export function composeNoScreenActivity(c: Container, archive: CatalogueSource, request: NoScreenActivityRequest): ComposedNoScreenActivity {
  const names = request.devices.map((one) => one.name);
  if (names.length === 0) throw new ComposeError('an activity of no devices switches nothing');
  if (new Set(names).size !== names.length) throw new ComposeError('a device is in the activity twice');
  if (!names.includes(request.channel)) {
    throw new ComposeError(`the activity ends in ${request.channel}'s map, which is not one of its devices; no compile shows that`);
  }
  assertNoVariablesOutsideLists(c);
  const groupOf = new Map(devices(c).flatMap((one) => (one.group === undefined ? [] : [[one.name, one.group] as const])));
  for (const name of names) {
    if (!groupOf.has(nameOfLabel(name))) throw new ComposeError(`no device called ${name} with codes here`);
  }

  // The order: the metadata archive's, which is the account's, ascending `Index`. Six compiles have two or more power
  // steps; on three of them, of two setups, the archive's order is not the group order, and on all six it is the
  // order Logitech wrote; the test setup's two inputs follow it as well, one sample of the inputs' order.
  const archived = metadataArchive(c)?.devices ?? [];
  const indexOf = (name: string): number => {
    const found = archived.find((one) => one.name === name);
    if (found === undefined) throw new ComposeError(`the metadata archive does not name ${name}, so its place in the activity is not known`);
    return found.index;
  };
  const ordered = request.inGivenOrder === true
    ? [...request.devices]
    : [...request.devices].sort((a, b) => indexOf(a.name) - indexOf(b.name));

  // Watch TV's binding now, and the flag, both read before anything moves.
  const bound = keyMaps(c)[0]!.entries.find((one) => one.tag === (PRESS | WATCH_TV_SCAN));
  if (bound !== undefined && bound.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError('Watch TV is bound to something other than a list');
  const flagThere = stateVariables(c).find((one) => one.name === ACTIVITY_FLAG);
  if (flagThere !== undefined) {
    const record = stateRecords(c)?.[flagThere.index];
    if (record === undefined || record.second !== 1 || record.values.length !== 0) {
      throw new ComposeError(`${ACTIVITY_FLAG} here is not a flag of two values and no transitions`);
    }
  }

  // The inputs, planned and refused before any byte moves.
  const inputs = ordered.flatMap((device) => {
    if (device.input === undefined) return [];
    const label = nameOfLabel(device.name);
    if (deviceVariables(c).some((one) => one.device === label && one.property === INPUT_PROPERTY)) {
      throw new ComposeError(`${device.name} holds an input variable already, and replacing one is not composed`);
    }
    return [{ device, label, group: groupOf.get(label)!, plan: inputOf(c, archive, device) }];
  });

  // 1. The input commands' records. **Each is the command's one block copy**, the catalogue code's first block less
  //    its opening silence with no held block, as the favourite channels' digits are: all 19 of the Denon's in
  //    Logitech's compile of the test setup are, word for word, `noscreenactivity.test.ts`. So each is built in a
  //    scratch copy as the device composer builds a command, its copy taken, `oneBlockCopy`, and appended to the
  //    device's group, `appendCopyRecord`, unless the group holds that copy already. **A command the input holds for a
  //    time is its long press version**, the frames that start inside the hold in one block with no held block and no
  //    lead in, as a power step held for a time is built: the Philips television's DirectionUp held for two seconds is
  //    nineteen frames, word for word as Logitech's compile holds it. Each send of an input once, by command and hold.
  let current = c;
  let recordsAdded = 0;
  const copies = new Map<string, Map<string, number>>();
  for (const one of inputs) {
    if (one.plan.kind !== 'sends') continue;
    const planned = catalogueDevicePlan(current, archive, {
      manufacturer: one.device.manufacturer!, model: one.device.model!, label: one.device.name, full: true,
      ...(one.device.sending === undefined ? {} : { sending: one.device.sending }),
      ...(one.device.learned === undefined ? {} : { learned: one.device.learned }),
      ...(one.device.timing === undefined ? {} : { stated: { timing: one.device.timing } }),
    });
    const sends = new Map<string, InputStep & { kind: 'send' }>();
    for (const step of one.plan.moves.flat()) {
      if (step.kind === 'send') sends.set(sendKey(step), step);
    }
    const codes = new Map<string, number>();
    for (const [key, step] of sends) {
      const stated = planned.device.commands[commandIndex(planned.commandNames, step.command)]!;
      const command = step.holdMs === undefined ? stated : { ...stated, holdMs: step.holdMs };
      const scratch = parse(composeIrGroup(current, [command]).bytes);
      const own = irGroups(scratch)![one.group]!.addresses;
      const composed = irGroups(scratch)!.at(-1)!.addresses;
      let found = oneBlockCopy(scratch, [...own, ...composed], own.length);
      // A command whose record has no held block is a copy already: the code a device kept on the codes the remote
      // stored holds for an input, since the compile it came from sent the input as a copy. It is the group's where
      // the group holds it, and appended as it stands otherwise, so it sends what the remote sent.
      if ('code' in found && found.code >= own.length) {
        const copy = recordAsCopy(scratch, composed[found.code - own.length]!);
        const held = copyIndex(scratch, own, copy);
        found = held >= 0 ? { code: held } : { copy };
      }
      if ('code' in found) {
        codes.set(key, found.code);
        continue;
      }
      const appended = appendCopyRecord(current, one.group, found.copy, arraysStart);
      current = parse(appended.bytes);
      codes.set(key, appended.code);
      recordsAdded += 1;
    }
    copies.set(one.label, codes);
  }

  // 2. The list layout: the input sends first, so that the variables' records can name them before the lists exist; a
  //    variable's insertion moves no list. **An input of one code** is one list of its own sending it. **An input of
  //    several steps** is a list of its own, `inputStepsList`, calling per send the send list of that record, one per
  //    record of the device shared by every input that sends it, and holding each pause as a bare `0x7C` on the
  //    device's group, as Logitech's compile of the Philips television holds its five such inputs; that compile's OK
  //    is sent by a send list the configuration held already for the same copy, where ours makes one of its own.
  const firstList = current.pointerArray(7)?.length;
  if (firstList === undefined) throw new ComposeError('raw slot 7 does not read as the action list table');
  const sendBodies: Body[] = [];
  const pushList = (body: Body): number => {
    sendBodies.push(body);
    return firstList + sendBodies.length - 1;
  };
  const records: { label: string; values: number; record: Uint8Array }[] = [];
  for (const one of inputs) {
    if (one.plan.kind === 'states') {
      records.push({ label: one.label, values: 1, record: encodeStateRecord(1, []) });
      continue;
    }
    const { group, label } = one;
    const codes = copies.get(label)!;
    const shared = new Map<number, number>();
    const sendListOf = (code: number): number => {
      const there = shared.get(code);
      if (there !== undefined) return there;
      const list = pushList(bodyOf(sendList(group, code, DEVICE_QUANTITY_DEFAULT)));
      shared.set(code, list);
      return list;
    };
    const transitions = one.plan.moves.map((move, k) => {
      const [first] = move;
      let list: number;
      if (move.length === 1 && first!.kind === 'send') {
        list = pushList(bodyOf(sendList(group, codes.get(sendKey(first!))!, DEVICE_QUANTITY_DEFAULT)));
      } else {
        const steps = move.map((step): InputStepWrite => (step.kind === 'send'
          ? { kind: 'send', list: sendListOf(codes.get(sendKey(step))!) }
          : { kind: 'wait', group, tenths: step.tenths }));
        list = pushList(bodyOf(inputStepsList(steps)));
      }
      return { from: FROM_ANY, to: k, instruction: { operand: list, opcode: ACTION_LIST_INDEX_OPCODE } as Instruction };
    });
    records.push({ label, values: one.plan.values, record: encodeStateRecord(one.plan.values, transitions) });
  }

  // 3. The variables: each input's, then the flag where there is none. Each goes in at `narrow`, below which the
  //    ones before it now sit, so none of them moves again.
  const inputVariables = new Map<string, number>();
  for (const one of records) {
    const appended = appendNarrowStateVariable(current, one.record, `${one.label}_${INPUT_PROPERTY}_${one.values}`);
    current = parse(appended.bytes);
    inputVariables.set(one.label, appended.variable);
  }
  if (flagThere === undefined) current = parse(appendNarrowStateVariable(current, encodeStateRecord(2, []), ACTIVITY_FLAG).bytes);
  const variableOf = (name: string): number => stateVariables(current).find((one) => one.name === name)!.index;
  const flag = variableOf(ACTIVITY_FLAG);
  for (const label of inputVariables.keys()) {
    const one = records.find((record) => record.label === label)!;
    inputVariables.set(label, variableOf(`${label}_${INPUT_PROPERTY}_${one.values}`));
  }

  // 4. The activity's own lists, read off the configuration as it is now, its variables numbered for good.
  const power = ordered.map((device) => powerStepOf(current, device.name, groupOf.get(nameOfLabel(device.name))!));
  const writes = inputs.map((one) => ({ variable: inputVariables.get(one.label)!, value: one.plan.kind === 'sends' ? one.plan.value : 0 }));
  const map = mapOfGroup(current, groupOf.get(nameOfLabel(request.channel))!);
  const bodies: Body[] = [...sendBodies];
  const next = (body: Body): number => {
    bodies.push(body);
    return firstList + bodies.length - 1;
  };
  const main = next([]);
  const steps: ActivityStepWrite[] = [];
  for (const one of power) {
    if (one.kind === 'toggle') {
      steps.push({ kind: 'toggle', send: one.send, group: groupOf.get(nameOfLabel(one.device))!, wait: one.wait });
    } else {
      const helper = next(bodyOf(flipList(one.variable)));
      steps.push({ kind: 'call', list: next(bodyOf(gateList(0, helper))) });
    }
  }
  const flagGate = next(bodyOf(gateList(0, next(bodyOf(flipList(flag))))));
  // The arm: the null instruction, the one write, or a list of them, as the seven compiles hold it.
  const arm: ConditionArm = writes.length === 0 ? { kind: 'none' }
    : writes.length === 1 ? { kind: 'write', ...writes[0]! } : { kind: 'call', list: next(bodyOf(writesList(writes))) };
  const conditionGate = next(bodyOf(gateList(1, next(bodyOf(conditionList(flag, arm))))));
  bodies[main - firstList] = bodyOf(activityList(steps, flagGate, conditionGate, map));

  const appended = appendActionLists(current, bodies, highestEnd(listExtents(current)));
  if (appended.first !== firstList) throw new ComposeError('the action lists moved while the variables went in');
  current = parse(appended.bytes);

  // 5. Watch TV's press: the binding there pointed at the new list in place, its operand two bytes after its tag,
  //    or a binding put in where there is none.
  if (bound !== undefined) {
    const table = keyMaps(current)[0]!;
    if (taggedListExtent(current.blob, table.start)?.wide !== false) throw new ComposeError('the key table is not in the narrow form');
    const k = table.entries.findIndex((one) => one.tag === (PRESS | WATCH_TV_SCAN));
    const at = table.start + 1 + 4 * k + 1;
    current.blob.set([main & 0xff, main >> 8], at);
    current = parse(current.blob);
  } else {
    current = withMapEntries(current, 0, [{ tag: PRESS | WATCH_TV_SCAN, operand: main, opcode: ACTION_LIST_INDEX_OPCODE }]);
  }

  return {
    bytes: restamped(current.blob),
    list: main,
    ...(bound === undefined ? {} : { replaced: bound.operand }),
    power,
    flag: { variable: flag, reused: flagThere !== undefined },
    inputs: inputs.map((one) => ({
      device: one.device.name,
      variable: inputVariables.get(one.label)!,
      values: one.plan.kind === 'sends' ? one.plan.values : 1,
      value: one.plan.kind === 'sends' ? one.plan.value : 0,
    })),
    map,
    listsAdded: bodies.length,
    recordsAdded,
  };
}

/** The activity's name, the words printed on its key, and its kind in Logitech's word. */
const WATCH_TV_NAME = 'Watch TV';
const WATCH_TV_TYPE = 'WatchTV';

/** One of the family's list readers by its name, `NO_SCREEN_LIST_KINDS`, which the writers of the activity's lists sit beside. */
function readerOf(name: string): ListKind {

  const kind = NO_SCREEN_LIST_KINDS.find((one) => one.name === name);
  if (kind === undefined) throw new Error(`no list kind called ${name}`);

  return kind;

}

/**
 * **Watch TV read off a configuration**, `Family.ownActivities`: the list its press runs in entry 0, read back step by
 * step into what the composer above writes, so that a takeover can state it in a document. Empty where nothing is bound
 * to the key, and one activity otherwise, with whatever of it was not read said, `OwnActivityUnread`.
 *
 * **What it reads**, each step of the list as `composeNoScreenActivity` writes it and as Logitech's compiles hold it,
 * `reference/architectures/harmony-300-350/memory.md` "The activity":
 *
 * * **a toggle**, a call of a list sending one code and then one `0x7C` on that code's device: the device switched by
 *   its one power code, and the activity's own wait after it;
 * * **a flip of a power variable**, the register loaded with 0 and a call of the two armed compare: the device whose
 *   variable it is, switched through its own lists;
 * * **the flag's flip**, the same shape on `ActivityPowerState_2`, which switches no device;
 * * **the input gate**, the register loaded with 1 and a call of the one armed compare of the flag, whose arm is
 *   nothing, one input write or a list of them: each write the device whose input variable it is, and the value;
 * * **the map selected at the end**, the device whose key selects that map, `mapOfGroup`.
 *
 * **An older generation of Logitech's compiler** writes a toggle's list as the send and its quantity with no cancel,
 * and no flag and no gate, `h300_config`: read the same way, since a toggle is read by the code its list sends and not
 * by the list's shape. A step of any other shape, or one naming a variable that is no device's, is `step`; a list
 * ending in no select, or a select of a map no device key selects, is `end`; a key bound to no list is `list`.
 */
export function readWatchTv(c: Container): OwnActivity[] {

  const bound = keyMaps(c)[0]?.entries.find((one) => one.tag === (PRESS | WATCH_TV_SCAN));
  if (bound === undefined) return [];

  const none = {
    name: WATCH_TV_NAME,
    type: WATCH_TV_TYPE,
    switches: [],
    inputs: [],
  };

  const lists = c.actionLists() ?? [];
  const main = bound.opcode === ACTION_LIST_INDEX_OPCODE ? lists[bound.operand] : undefined;
  if (main === undefined) return [{ ...none, unread: [{ part: 'list' }] }];

  // A device's variables by what each tracks, and a device's group by its label.
  const groupOfLabel = new Map(devices(c).flatMap((one) => (one.name === undefined || one.group === undefined
    ? []
    : [[one.name, one.group] as const])));
  const groupOfVariable = (variable: number, property: string): number | undefined => {
    const found = deviceVariables(c).find((one) => one.index === variable && one.property === property);
    return found === undefined ? undefined : groupOfLabel.get(found.device);
  };
  const flag = stateVariables(c).find((one) => one.name === ACTIVITY_FLAG)?.index;
  const codesOf = infraredCodesPerList(c);

  const [gate, flip, condition, writes] = ['gate lists', 'flip lists', 'condition lists', 'input write lists'].map(readerOf);
  const read = (kind: ListKind, list: number): number[] | undefined => {
    const body = lists[list];
    return body === undefined ? undefined : kind.read(body);
  };

  const switches: { group: number; step: number; wait?: number }[] = [];
  const inputs: { group: number; variable: number; value: number }[] = [];
  const unread: OwnActivityUnread[] = [];

  // The end: the last instruction selecting a map, and the device whose key selects it.
  const last = main.at(-1);
  const selects = last?.opcode === SELECT_BINDING_SET && (last.operand & SELECT_BINDING_SET_MASK) === SELECT_BINDING_SET_MASK;
  const steps = selects ? main.slice(0, -1) : main;
  let endsIn: number | undefined;
  if (selects) {
    endsIn = [...groupOfLabel.values()].find((group) => {
      try {
        return mapOfGroup(c, group) === (last!.operand & 0xff);
      } catch (error) {
        if (error instanceof ComposeError) return false;
        throw error;
      }
    });
  }
  if (endsIn === undefined) unread.push({ part: 'end' });

  for (let step = 0; step < steps.length; step += 1) {

    const one = steps[step]!;
    const next = steps[step + 1];

    if (one.opcode !== ACTION_LIST_INDEX_OPCODE) {
      unread.push({ part: 'step', step });
      continue;
    }

    // A toggle: one code sent, then the activity's own wait on that code's device.
    if (next?.opcode === DEVICE_QUANTITY) {
      const sent = codesOf.get(one.operand) ?? [];
      const group = next.operand >> 8;
      if (sent.length === 1 && sent[0]!.group === group) {
        switches.push({ group, step, wait: next.operand & 0xff });
      } else {
        unread.push({ part: 'step', step });
      }
      step += 1;
      continue;
    }

    // A gate: the register loaded, then a flip of a variable or the activity's condition.
    const [value, called] = read(gate!, one.operand) ?? [];
    if (value === 0 && called !== undefined) {
      const [variable] = read(flip!, called) ?? [];
      const group = variable === undefined ? undefined : groupOfVariable(variable, POWER_PROPERTY);
      if (group !== undefined) switches.push({ group, step });
      else if (variable === undefined || variable !== flag) unread.push({ part: 'step', step });
      continue;
    }

    if (value === 1 && called !== undefined) {
      const [tested, kind, a, b] = read(condition!, called) ?? [];
      const written = kind === 0 ? [] : kind === 1 ? [a!, b!] : kind === 2 ? read(writes!, a!) : undefined;
      if (tested !== flag || written === undefined) {
        unread.push({ part: 'step', step });
        continue;
      }
      for (let k = 0; k < written.length; k += 2) {
        const group = groupOfVariable(written[k]!, INPUT_PROPERTY);
        if (group === undefined) unread.push({ part: 'step', step });
        else inputs.push({ group, variable: written[k]!, value: written[k + 1]! });
      }
      continue;
    }

    unread.push({ part: 'step', step });

  }

  // A step with two writes that name no device is one step not read, said once.
  const said = new Set<string>();

  return [{
    ...none,
    switches,
    inputs,
    ...(endsIn === undefined ? {} : { endsIn }),
    unread: unread.filter((one) => !said.has(JSON.stringify(one)) && said.add(JSON.stringify(one)) !== undefined),
  }];

}
