/**
 * **A device the catalogue does not know, made of commands learned off its original remote**, R11: what a person says
 * of it, its maker, its model, its kind, how it is switched on and off and how its inputs are changed, and the codes a
 * learn caught, turned into the device `recipe.addDevice` takes, its definition saying it was learned.
 *
 * **What Logitech's client does, which this follows.** Where a search for a device finds nothing, MyHarmony asks the
 * person to make sure of the maker and the model, then which kind of device it is, then how the original remote
 * switches it on and off, then, for a kind of device that has inputs, how it changes them, and then has the person teach
 * each command the answers call for, before a list the service supplies for that kind. It names the commands it asks
 * for itself: `Power Toggle` for a device one button switches, `Power On` and `Power Off` for one two buttons do, nothing
 * for one the remote does not switch, which this names as the catalogue spells the same three, below; `Input` and the input's name for each input a button of its own reaches, and
 * `InputNext` for inputs a button steps through. Those it asks for first and does not let the person skip. It keeps
 * every taught command by the name it asked for, sends the service the device as one added with no match, its kind,
 * maker and model, and gives the power on delay 3500 milliseconds. The reading, with each fact's file and function in
 * Logitech's client, is the lab's `work/takeover-650/learned-device-in-myharmony.md`;
 * `reference/logitech/clients.md` says what the client is as a source.
 *
 * **What the service did, and what this does in its place.** The service supplied the rest of the list of commands to
 * teach for a kind of device, kept the device and its commands, and compiled the configuration. Here the application
 * chooses which further commands a person teaches and names them; the device is a definition carried in the document,
 * as a catalogue device's is, `RecipeDefinition`; and the build is the family's, as for any other device.
 *
 * **The device as a definition.** Its record states the maker and the model as the person gave them, the kind as
 * Logitech's numeric device type, `CatalogueDevice.deviceType`, its power and inputs naming the commands the client
 * names, and its delays: the client's 3500 milliseconds after power on, and every other delay 0 and one send per press,
 * since a learned code already holds every frame the original remote sent; the client states none of those, so the zeros
 * are this library's choice, as a device kept on a configuration's codes has them. **It has no command of a codeset**:
 * every command is the document's own, `RecipeDevice.commands`, each holding its learned code, as a person's learned
 * command does, `recipe.setDeviceCommand`. **Its source is `learned`**, `CODE_LEARNED`, on the definition and on every
 * code, so the document says where the device came from for as long as it holds it, decision 58, and nothing is guessed:
 * a code from anywhere else is refused here. Its catalogue entry is `learned/0`, numbered past any other learned device's
 * when it is added, `carriedName`, as a device kept on a configuration's codes is named by its place.
 *
 * **What is ours and not the client's**: the zeros above; the power commands' names as the catalogue spells them,
 * `PowerToggle`, `PowerOn` and `PowerOff`, where the client's constants carry a space. They are the same three
 * commands, and every table of this library that places a command by its name, a key's default and a page's order among
 * them, knows the catalogue's spelling: under the client's, a learned device's power toggle was a command of a name no
 * catalogue device has, which an application had to spell two ways and a default key map missed. The client's own
 * inputs' names, `InputNext` and `Input` before a name, are already spelt as the catalogue spells its inputs; the inputs' number in the record, 1 for inputs reached by
 * their own commands and 2 for inputs stepped through, the numbers the archive's records pair with those two shapes, where
 * the client's own enumeration numbers stepping 3; and that an input reached through an on screen menu is not offered
 * here, since the client builds such an input's steps in a flow this reading did not follow, so a person states one
 * through `recipe.setDevice`'s `inputs` after the device is added.
 *
 * Loads anywhere and asks the host for nothing, like the rest of the toolkit.
 *
 * @privateRemarks
 * R11; decision 2 for the client as the source; decision 11 and 58 for the provenance.
 */
import type { CarriedDevice } from '../catalogue/search.ts';
import { deviceDriving } from '../catalogue/driving.ts';
import { CODE_LEARNED } from './learning.ts';
import { RecipeError, type RecipeLearnedCode } from './recipe.ts';
import type { NewDevice } from './toolkit.ts';

/**
 * **How a learned device is switched on and off**, as the client asks it: `toggle`, one button of the original remote
 * switches it both ways; `discrete`, one button switches it on and another off; `none`, the remote does not switch it,
 * the client's answer "The remote doesn't turn the device on or off".
 */
export type LearnedPower =
  | 'toggle'
  | 'discrete'
  | 'none';

/**
 * **How a learned device's inputs are changed**, as the client asks it, with the inputs' names in the order the person
 * gives them: `discrete`, a button of the original remote reaches each input; `stepped`, one button steps from each input
 * to the next. The client's third answer, an on screen menu, is not offered here, the module's header says why.
 */
export interface LearnedInputs {
  readonly way:
    | 'discrete'
    | 'stepped';
  readonly names: readonly string[];
}

/**
 * **A device made of learned commands, as a person describes it**: what the remote calls it, its maker and model as the
 * person gives them, its kind as Logitech's numeric device type, how it is switched and how its inputs are changed, and
 * its commands, each name with the code a learn caught, `recipe.codeOfCapture`. Every command the client asks for first,
 * `commandsToTeach`, is among them.
 *
 * @privateRemarks
 * R11.
 */
export interface LearnedDevice {
  readonly name: string;
  readonly manufacturer: string;
  readonly model: string;
  /**
   * Logitech's numeric device type, as the client resolves it from the kind of device a person chooses and the questions
   * it asks of that kind: 1 a television, 2 a VCR, 4 a DVD player, 5 a stereo receiver, and the rest as the catalogue
   * numbers them, `CatalogueDevice.deviceType`.
   */
  readonly type: number;
  readonly power: LearnedPower;
  /** Absent for a device with no inputs to change, and only given for a kind of device the client asks inputs of. */
  readonly inputs?: LearnedInputs;
  /** Every command by its name, each the code a learn caught, its source `learned`. */
  readonly commands: Readonly<Record<string, RecipeLearnedCode>>;
}

/**
 * **The power on delay the client gives a device a person teaches**, in milliseconds: 3500, written on the device's
 * power where no definition states one.
 */
export const LEARNED_POWER_ON_DELAY_MS = 3500;

/**
 * **The kinds of device the client asks inputs of**, by Logitech's numeric device type: the televisions, projectors and
 * monitors, the DVD and VCR combinations, the receivers, amplifiers and mini systems, and the audio and video switch. Every
 * other kind it gives no inputs, a kind it does not list among them.
 */
const TYPES_WITH_INPUTS: ReadonlySet<number> = new Set([
  1, 5, 7, 13, 15, 19, 21, 22, 25, 30, 32, 34, 35, 37, 38, 47, 48,
]);

/**
 * The commands that switch a device, per way of switching it: the client's three, as the catalogue spells them, the
 * module's header says why.
 */
const POWER_COMMANDS: Readonly<Record<LearnedPower, readonly string[]>> = {
  toggle: ['PowerToggle'],
  discrete: ['PowerOn', 'PowerOff'],
  none: [],
};

/** The client's name for the command that steps a device to its next input. */
const INPUT_NEXT = 'InputNext';

/** What the client puts before an input's name to name the command that reaches it. */
const INPUT_PREFIX = 'Input';

/**
 * The inputs' number in a learned device's record, per way, as the archive's records pair it with each shape: 1 with
 * inputs each reached by commands of their own, 2 with inputs stepped through by `next`, in 31 and 11 of the 31 and 11
 * records of the lab's sample of the archive. The client's own enumeration names stepping 3, which no record there holds.
 */
const INPUTS_TYPE: Readonly<Record<LearnedInputs['way'], number>> = {
  discrete: 1,
  stepped: 2,
};

/** Every delay of a learned device but the one after power on, the module's header says why: none. */
const LEARNED_TIMING = {
  interKeyDelay: 0,
  interDeviceDelay: 0,
  holdInterDeviceDelay: 0,
  powerOnDelay: LEARNED_POWER_ON_DELAY_MS,
  inputDelay: 0,
  connectedAppPowerOnDelay: 0,
  pressMinRepeats: 1,
  isInterKeyDelayOptimized: false,
} as const;

/** The catalogue entry a learned device is added under, numbered past any other learned device's, `carriedName`. */
const LEARNED_ENTRY = `${CODE_LEARNED}/0`;

/** The codeset a learned device's record names, which no catalogue holds: its entry's number after the source. */
const LEARNED_CODESET = `${CODE_LEARNED} 0`;

/**
 * **The commands the client asks a person to teach first**, which it does not let the person skip, in its order: the
 * power commands for the way the device is switched, then the inputs' commands for the way they are changed. The client
 * asks for more after these, from a list its service supplies for the kind of device; that list is not held here, so an
 * application chooses what else a person teaches and what it is called.
 *
 * @privateRemarks
 * R11.
 */
export function commandsToTeach(
  power: LearnedPower,
  inputs?: LearnedInputs,
): string[] {

  const powered = [...(POWER_COMMANDS[power] ?? [])];

  if (inputs === undefined) return powered;

  if (inputs.way === 'stepped') return [...powered, INPUT_NEXT];

  return [...powered, ...inputs.names.map((name) => `${INPUT_PREFIX}${name}`)];

}

/**
 * **A device made of learned commands, as `recipe.addDevice` takes it**: its definition, a record of the maker, model,
 * kind, power, inputs and delays and no command of a codeset, its source `learned`, and its commands, each a code of the
 * document's own. The module's header says what the record holds and why. `recipe.addDevice` refuses it where any device
 * is refused: over the model's device count or under a name another device has.
 *
 * Throws `RecipeError`, naming what is wrong, for a maker, model or command name that is empty, a type that is not a
 * whole number from 1, a way of switching or of changing inputs the client does not offer, inputs for a kind of device
 * the client asks none of or with no name, an empty name or one given twice, a command the client asks for first that
 * has no code, and a code that is not held as pulses with the source `learned`, since a device of learned commands holds
 * nothing else and a source is never guessed.
 *
 * @privateRemarks
 * R11; decision 58.
 */
export function learnedDevice(device: LearnedDevice): NewDevice {

  const {
    manufacturer,
    model,
    type,
    power,
    inputs,
    commands,
  } = device;

  for (const [what, value] of [['maker', manufacturer], ['model', model]] as const) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw new RecipeError(`a learned device's ${what} is empty`);
    }
  }

  if (!Number.isInteger(type) || type < 1) {
    throw new RecipeError(`a learned device's type, ${String(type)}, is not one of Logitech's device types`);
  }

  if (!Object.hasOwn(POWER_COMMANDS, power)) {
    throw new RecipeError(`a learned device is switched ${String(power)}, which is no way the client offers`);
  }

  if (inputs !== undefined) inputsHeld(inputs, type);

  learnedCodes(commands);

  const missing = commandsToTeach(power, inputs).filter((name) => !Object.hasOwn(commands, name));

  if (missing.length > 0) {
    throw new RecipeError(
      `a learned device switched ${power}${inputs === undefined ? '' : ` with ${inputs.way} inputs`} is taught `
        + `${missing.join(', ')} first, and no code is given for ${missing.length === 1 ? 'it' : 'them'}`,
    );
  }

  const record = {
    manufacturer,
    model,
    globalDeviceId: 0,
    deviceType: type,
    codeset: LEARNED_CODESET,
    timing: LEARNED_TIMING,
    power: powerRecord(power),
    ...(inputs === undefined ? {} : { inputs: inputsRecord(inputs) }),
  };

  // Read back by the catalogue's own reader, so a record it would refuse is refused here, where the device is named.
  deviceDriving(record);

  const carried: CarriedDevice = {
    source: CODE_LEARNED,
    entry: LEARNED_ENTRY,
    definition: {
      record,
      commands: [],
      source: CODE_LEARNED,
    },
    protocols: [],
  };

  return {
    name: device.name,
    device: carried,
    commands: { ...commands },
  };

}

/** Hold inputs to what the client offers a device of `type`, or refuse them naming what is wrong. */
function inputsHeld(inputs: LearnedInputs, type: number): void {

  if (!TYPES_WITH_INPUTS.has(type)) {
    throw new RecipeError(`the client asks no inputs of a device of type ${type}, and inputs are given for it`);
  }

  if (!Object.hasOwn(INPUTS_TYPE, inputs.way)) {
    throw new RecipeError(`a learned device's inputs are changed ${String(inputs.way)}, which is no way offered here`);
  }

  const { names } = inputs;

  if (!Array.isArray(names) || names.length === 0) {
    throw new RecipeError('a learned device\'s inputs name no input');
  }

  const seen = new Set<string>();

  for (const name of names) {
    if (typeof name !== 'string' || name.trim() === '') throw new RecipeError('a learned device has an input with no name');
    if (seen.has(name)) throw new RecipeError(`a learned device names its input ${name} twice`);
    seen.add(name);
  }

}

/**
 * Hold a learned device's commands to codes learned from hardware: at least one, every name given, and every code held
 * as pulses with the source `learned`, `codeOfCapture`'s. Refuses naming the first command that is not.
 */
function learnedCodes(commands: Readonly<Record<string, RecipeLearnedCode>>): void {

  if (commands === null || typeof commands !== 'object' || Array.isArray(commands)) {
    throw new RecipeError('a learned device\'s commands are no record of names and codes');
  }

  const names = Object.keys(commands);

  if (names.length === 0) throw new RecipeError('a learned device has no command');

  for (const name of names) {

    if (name.trim() === '') throw new RecipeError('a learned device has a command with no name');

    const code = commands[name] as Partial<RecipeLearnedCode> | undefined;

    if (code === null || typeof code !== 'object' || !Array.isArray(code.learned)) {
      throw new RecipeError(`${name}'s code is not one held as pulses, which a learn gives`);
    }

    if (code.source !== CODE_LEARNED) {
      throw new RecipeError(
        `${name}'s code states the source ${code.source === undefined ? 'nothing' : code.source}, where a command of a `
          + `learned device is learned, ${CODE_LEARNED}`,
      );
    }

  }

}

/** The record's power for a way of switching, naming the client's commands. */
function powerRecord(power: LearnedPower): Readonly<Record<string, unknown>> {

  if (power === 'toggle') {
    return {
      type: 'toggle',
      toggle: [...POWER_COMMANDS.toggle],
    };
  }

  if (power === 'discrete') {
    return {
      type: 'discrete',
      on: [POWER_COMMANDS.discrete[0]],
      off: [POWER_COMMANDS.discrete[1]],
    };
  }

  return { type: 'none' };

}

/** The record's inputs for a way of changing them, naming the client's commands. */
function inputsRecord(inputs: LearnedInputs): Readonly<Record<string, unknown>> {

  if (inputs.way === 'stepped') {
    return {
      type: INPUTS_TYPE.stepped,
      list: inputs.names.map((name) => ({ name })),
      next: [INPUT_NEXT],
    };
  }

  return {
    type: INPUTS_TYPE.discrete,
    list: inputs.names.map((name) => ({
      name,
      commands: [`${INPUT_PREFIX}${name}`],
    })),
  };

}

/**
 * **A device kept on the codes a remote stored, given back as the learned device our record says it was**, for a
 * takeover, `finishTakeover`: `kept`, the definition a takeover makes of a device it keeps, `keptDevice`, with the source
 * `learned`, the maker, model and kind our record states, `TakeoverDevice.learned`, and a learned device's delays, over
 * which the takeover then states what the configuration holds otherwise. Its power and inputs stay what the takeover
 * read off the configuration, which is what the remote does. A maker or a model the record does not state is the
 * device's name, as a kept device's model is; a kind it does not state is 0, Logitech's number for one not known.
 *
 * **Only the device is said to be learned.** Our record states where a device came from and nothing of each code, so
 * the codes a takeover keeps stay marked as read off a configuration, `CODE_FROM_A_CONFIGURATION`: a code is never said
 * to be learned on a guess, decision 58.
 *
 * @privateRemarks
 * R11; decision 52; decision 58.
 */
export function keptAsLearned(
  kept: CarriedDevice,
  name: string,
  learned: { readonly manufacturer?: string; readonly model?: string; readonly type?: number },
): CarriedDevice {

  const record = {
    ...kept.definition.record,
    manufacturer: learned.manufacturer ?? name,
    model: learned.model ?? name,
    deviceType: learned.type ?? 0,
    codeset: LEARNED_CODESET,
    timing: LEARNED_TIMING,
  };

  return {
    source: CODE_LEARNED,
    entry: LEARNED_ENTRY,
    definition: {
      record,
      commands: [],
      source: CODE_LEARNED,
    },
    protocols: [],
  };

}
