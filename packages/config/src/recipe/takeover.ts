/**
 * **A setup made with other software, taken over: the beginning.** A configuration read off a remote says which
 * devices it drives, by the names a person gave them, which codes each sends, as numbers, and which activities there
 * are. It does not say which make and model a device is, nor what any of its commands is called. So a takeover is
 * begun here, `beginTakeover`, as data an application shows a person: the devices and the activities found, and what
 * is still open, each device to choose from a source of devices and each name that could not be read. The person
 * chooses each device, one by one, and each choice is held against the remote, `choiceFit`: how many of the codes
 * the remote sends for the device are in the code set of the device chosen.
 *
 * **Why the person chooses.** Finding a device from its codes alone needs every code set of the archive in hand,
 * which an application that reads the archive over the network does not hold; one device's code set, the one a person
 * picked, it does. The check is the same comparison turned round: not "which of 54610 code sets holds these numbers"
 * but "does this one".
 *
 * **What a code's number is.** A configuration holds a code as the rhythm its lamp blinks, and the reader of that
 * rhythm gives the number it spells, `irFrame`. The archive writes the same number inside a command's keycode. Both
 * are compared as `codeKey` writes them, since the archive pads a number to whole nibbles and the reader does not. A
 * code whose rhythm the reader does not take as a frame has no number and takes no part in the count. **A device may
 * have codes and next to no number**: in the configurations Logitech's software built that were tried, one device of
 * four or five had 51 or 59 codes and one number or none. A choice for such a device is held against nothing,
 * `ChoiceFit.of` saying so, and an application says the choice could not be checked.
 *
 * **An activity's devices are read from its start and from its keys together.** The start states the devices it
 * switches on, in the order it switches them, the input each is put on, and the devices it switches off,
 * `activityStartWrites`; the keys say which devices it sends a command to. Neither is all of it alone: read from the
 * build of a setup whose document is known, the keys left out a device that is switched on and put on an input and
 * sent no key in three of five activities, and a start says nothing of a device that is left on between activities.
 * An input is given as the value the configuration writes and the numbers of the codes that switch to it, since the
 * configuration states no input's name; the name comes with the device chosen.
 *
 * **Which models**: the configurations whose devices and codes the readers read, a Harmony One, 600, 650 and 700's
 * among them; what each reader covers is its own to say. Nothing here builds, and nothing reads the disk.
 *
 * @privateRemarks
 * R83; decision 50.
 */
import { codeKey } from '../catalogue/catalogue.ts';
import type { CarriedDevice } from '../catalogue/search.ts';
import type { Container } from '../container/gspm.ts';
import { familyOf } from '../families/registry.ts';
import { irGroups } from '../infrared/ir.ts';
import { irFrame } from '../infrared/irframe.ts';
import { SEND_INFRARED } from '../inventory/instructions.ts';
import { activities, devices } from '../inventory/inventory.ts';
import { activityStartWrites } from '../inventory/activities.ts';
import { INPUT_PROPERTY, POWER_PROPERTY } from '../inventory/power.ts';
import { deviceVariables } from '../inventory/statevariables.ts';
import { STATE_WRITE_BASE } from '../container/actions.ts';
import { ACTION_LIST_INDEX_OPCODE, stateRecords } from '../container/sections.ts';

/** One device of a setup being taken over. */
export interface TakeoverDevice {
  /** Its place among the takeover's devices, which the activities and the open items name it by. */
  readonly index: number;
  /** The name the remote shows for it; undefined where the configuration states none that could be read. */
  readonly name: string | undefined;
  /** How many codes the configuration holds for it. */
  readonly codes: number;
  /**
   * The numbers its codes spell, each once, as `codeKey` writes one: what a choice of device is held against. Fewer
   * than `codes` where two codes spell one number or a code's rhythm is not read as a frame; empty for a device that
   * sends nothing.
   */
  readonly numbers: readonly string[];
}

/** One activity of a setup being taken over. */
export interface TakeoverActivity {
  readonly index: number;
  /** The name the remote shows for it; undefined where none could be read. */
  readonly name: string | undefined;
  /**
   * The devices it uses, by their `TakeoverDevice.index`: those its start switches on, in that order, then those it
   * only puts on an input, then those it only sends a command to.
   */
  readonly devices: readonly number[];
  /** The devices its start switches on, in the order it switches them. */
  readonly switchesOn: readonly number[];
  /** The devices its start switches off. */
  readonly switchesOff: readonly number[];
  /** The input its start puts a device on, one per device it states one for. */
  readonly inputs: readonly TakeoverInput[];
  /**
   * What its keys send while it runs, per device: the numbers of the codes, each once, as `TakeoverDevice.numbers`
   * writes them. Which device the volume keys go to and which the channel keys is read from these, once each
   * device is chosen and its commands have names.
   */
  readonly sends: readonly TakeoverSends[];
  /**
   * What each key of its map sends when pressed, by the key's scan code, in the map's order: what a key a person chose
   * otherwise is found by, held against what a build of the document gives the same key.
   */
  readonly keys: readonly TakeoverKey[];
}

/** One key of an activity's map, `TakeoverActivity.keys`. */
export interface TakeoverKey {
  /** The key's scan code on the remote the configuration was read from. */
  readonly scan: number;
  /**
   * Logitech's word for the key, the one a document names a key by, from the family of the remote the configuration
   * was read from; undefined where no family serves that remote, its family names no keys, or it names none at this
   * scan. A word holds on every model, where a scan is one family's.
   */
  readonly key?: string;
  /**
   * The codes its press sends, in order, each by the device it goes to, a `TakeoverDevice.index`, and the number it
   * spells; a code that does not read as a frame, or goes to a device not found, has no number or no device.
   */
  readonly sends: readonly { readonly device?: number; readonly number?: string }[];
}

/** The codes an activity's keys send to one device, `TakeoverActivity.sends`. */
export interface TakeoverSends {
  readonly device: number;
  readonly numbers: readonly string[];
}

/** One device put on an input by an activity's start. */
export interface TakeoverInput {
  readonly device: number;
  /**
   * The value the configuration writes for the input, counted from 0: the input's place among the device's inputs
   * as the software that built the configuration listed them.
   */
  readonly value: number;
  /** How many inputs the configuration keeps for the device: what `value` is a place among. */
  readonly of: number;
  /**
   * The numbers of the codes the device is sent when it is switched to this input, each once, as
   * `TakeoverDevice.numbers` writes them: what the input's name is found by in the device chosen. Empty where the
   * switch sends no code that reads as a frame.
   */
  readonly numbers: readonly string[];
}

/**
 * One thing a takeover still needs of a person, a closed list an application words itself:
 *
 * * `choose-device`: which make and model the device is, chosen from a source of devices, or the statement that it
 *   is none of them, after which it keeps its codes as they are;
 * * `name-device` and `name-activity`: a name, where the configuration states none that could be read.
 */
export type TakeoverOpen =
  | { readonly need: 'choose-device'; readonly device: number }
  | { readonly need: 'name-device'; readonly device: number }
  | { readonly need: 'name-activity'; readonly activity: number };

/** A takeover begun: what was found in the configuration, and what is still open. */
export interface Takeover {
  readonly devices: readonly TakeoverDevice[];
  readonly activities: readonly TakeoverActivity[];
  /** What is still needed of a person, the devices first, in the configuration's order. */
  readonly open: readonly TakeoverOpen[];
}

/**
 * **Begin the takeover of a configuration**: its devices with the numbers their codes spell, its activities with the
 * devices each uses, and what is still open. Every device is to be chosen; a device or an activity whose name could
 * not be read is to be named besides.
 */
export function beginTakeover(c: Container): Takeover {

  const groups = irGroups(c) ?? [];
  const read = devices(c);

  // The words of the remote's keys, from its own family's table turned round; none where no family names its keys.
  const named = familyOf(c)?.recipeKeys;
  const wordOfScan = new Map<number, string>();
  for (const word of named?.keys ?? []) {
    const scan = named!.scanOf(word);
    if (scan !== undefined) wordOfScan.set(scan, word);
  }

  // A device is its infrared group where it has one; the activities name their devices by group.
  const indexOfGroup = new Map<number, number>();

  const found: TakeoverDevice[] = read.map((one, index) => {

    const numbers = new Set<string>();

    if (one.group !== undefined) {
      indexOfGroup.set(one.group, index);
      for (const address of groups[one.group]?.addresses ?? []) {
        const frame = irFrame(c, address);
        if (frame !== undefined) numbers.add(codeKey(frame.value.toString(16)));
      }
    }

    return {
      index,
      // A configuration writes a space of a device's name as an underscore, which a name of its own cannot hold,
      // since the underscore is what parts a device's name from what follows it; so the space is given back.
      name: one.name?.replaceAll('_', ' '),
      codes: one.codes,
      numbers: [...numbers],
    };

  });

  // A device's own variables, by what each tracks: its power and its input.
  const deviceOfVariable = new Map<number, number>();
  read.forEach((one, index) => one.variables.forEach((variable) => deviceOfVariable.set(variable, index)));
  const propertyOf = new Map(deviceVariables(c).map((one) => [one.index, one.property]));
  const records = stateRecords(c);

  const made: TakeoverActivity[] = activities(c).map((one, index) => {

    const switchesOn: number[] = [];
    const switchesOff: number[] = [];
    const inputs: TakeoverInput[] = [];

    for (const write of activityStartWrites(c, one.set)) {
      const device = deviceOfVariable.get(write.variable);
      if (device === undefined) continue;
      const property = propertyOf.get(write.variable);
      if (property === POWER_PROPERTY) (write.value === 0 ? switchesOff : switchesOn).push(device);
      if (property === INPUT_PROPERTY) {
        inputs.push({
          device,
          value: write.value,
          // A record states the highest value its variable takes, so the count is one more.
          of: (records?.[write.variable]?.second ?? write.value) + 1,
          numbers: switchNumbers(c, write.variable, write.value),
        });
      }
    }

    const sentTo = one.devices.flatMap((group) => {
      const at = indexOfGroup.get(group);
      return at === undefined ? [] : [at];
    });

    // The numbers its keys send, gathered per device in the order a device is first sent to.
    const sent = new Map<number, Set<string>>();

    for (const code of one.sends) {
      const at = indexOfGroup.get(code.group);
      const address = groups[code.group]?.addresses[code.code];
      const frame = address === undefined ? undefined : irFrame(c, address);
      if (at === undefined || frame === undefined) continue;
      if (!sent.has(at)) sent.set(at, new Set());
      sent.get(at)!.add(codeKey(frame.value.toString(16)));
    }

    const keys: TakeoverKey[] = one.keys.map((key) => {
      const word = wordOfScan.get(key.scan);
      return {
        scan: key.scan,
        ...(word === undefined ? {} : { key: word }),
        sends: key.codes.map((code) => {
          const device = indexOfGroup.get(code.group);
          const address = groups[code.group]?.addresses[code.code];
          const frame = address === undefined ? undefined : irFrame(c, address);
          return {
            ...(device === undefined ? {} : { device }),
            ...(frame === undefined ? {} : { number: codeKey(frame.value.toString(16)) }),
          };
        }),
      };
    });

    return {
      index,
      name: one.name,
      devices: [...new Set([...switchesOn, ...inputs.map((input) => input.device), ...sentTo])],
      switchesOn,
      switchesOff,
      inputs,
      sends: [...sent].map(([device, numbers]) => ({ device, numbers: [...numbers] })),
      keys,
    };

  });

  const open: TakeoverOpen[] = [
    ...found.map((one) => ({ need: 'choose-device', device: one.index }) as const),
    ...found
      .filter((one) => one.name === undefined)
      .map((one) => ({ need: 'name-device', device: one.index }) as const),
    ...made
      .filter((one) => one.name === undefined)
      .map((one) => ({ need: 'name-activity', activity: one.index }) as const),
  ];

  return { devices: found, activities: made, open };

}

/** How deep `switchNumbers` follows one write into the next before giving up, as the readers of a start do. */
const SWITCH_DEPTH = 8;

/**
 * The numbers of the codes a variable's move to `value` sends, each once: what its transitions to that value run,
 * whichever value it moves from, nested lists followed, and a write to another variable followed into that variable's
 * own transitions, since a device with an input per code keeps a second variable between the input and its codes.
 * Bounded in depth and by the writes already followed, since two variables may write each other.
 */
function switchNumbers(c: Container, variable: number, value: number): string[] {

  const lists = c.actionLists();
  const records = stateRecords(c);
  const groups = irGroups(c) ?? [];
  const numbers = new Set<string>();
  const written = new Set<string>();

  if (lists === undefined || records === undefined) return [];

  const run = (opcode: number, operand: number, seen: Set<number>, depth: number): void => {

    if (depth > SWITCH_DEPTH) return;

    if (opcode >= STATE_WRITE_BASE) {
      write(opcode - STATE_WRITE_BASE, operand, depth + 1);
    } else if (opcode === ACTION_LIST_INDEX_OPCODE) {
      if (seen.has(operand)) return;
      seen.add(operand);
      for (const instruction of lists[operand] ?? []) run(instruction.opcode, instruction.operand, seen, depth + 1);
    } else if (opcode === SEND_INFRARED) {
      const address = groups[operand >>> 8]?.addresses[operand & 0xff];
      const frame = address === undefined ? undefined : irFrame(c, address);
      if (frame !== undefined) numbers.add(codeKey(frame.value.toString(16)));
    }

  };

  const write = (to: number, wanted: number, depth: number): void => {

    const key = `${to}=${wanted}`;

    if (written.has(key)) return;
    written.add(key);

    for (const transition of records[to]?.values ?? []) {
      if (transition.to === wanted) run(transition.opcode, transition.operand, new Set(), depth);
    }

  };

  write(variable, value, 0);

  return [...numbers];

}

/** How a device chosen fits the device on the remote, `choiceFit`. */
export interface ChoiceFit {
  /** How many of the numbers the remote's device sends the chosen device's code set holds. */
  readonly held: number;
  /** How many numbers the remote's device sends, `TakeoverDevice.numbers`: what `held` is out of. */
  readonly of: number;
  /** The numbers the chosen device's code set does not hold, as `TakeoverDevice.numbers` writes them. */
  readonly missing: readonly string[];
}

/** Every number a carried device's commands spell, as `codeKey` writes one. */
function numbersOfChoice(chosen: CarriedDevice): Set<string> {

  const out = new Set<string>();

  for (const command of chosen.definition.commands) {
    for (const value of command.keycode.matchAll(/\(0x([0-9A-Fa-f]+)\)/g)) out.add(codeKey(value[1]!));
  }

  return out;

}

/**
 * **A choice of device held against the remote**: of the numbers the remote's device sends, how many the chosen
 * device's code set holds, and which it does not. A count and never a verdict: the archive holds ranges of near
 * identical code sets, one per model of a series, so a right choice may miss a code a person taught the remote, and
 * a neighbour of the right model may hold them all. An application shows the count and lets the person judge. A
 * device that sends nothing fits every choice with 0 of 0.
 */
export function choiceFit(device: TakeoverDevice, chosen: CarriedDevice): ChoiceFit {

  const offered = numbersOfChoice(chosen);
  const missing = device.numbers.filter((number) => !offered.has(number));

  return {
    held: device.numbers.length - missing.length,
    of: device.numbers.length,
    missing,
  };

}
