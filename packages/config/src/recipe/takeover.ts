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
 * **An activity's devices are the ones the reader finds it addressing, and that is not all it uses.** Read from the
 * build of a setup whose document is known, three of five activities came back without a device they switch on and
 * put on an input and send no key to. The rest of an activity is taken over from its start, which is a later step.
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
import { irGroups } from '../infrared/ir.ts';
import { irFrame } from '../infrared/irframe.ts';
import { activities, devices } from '../inventory/inventory.ts';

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
  /** The devices it uses, by their `TakeoverDevice.index`. */
  readonly devices: readonly number[];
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
      name: one.name,
      codes: one.codes,
      numbers: [...numbers],
    };

  });

  const made: TakeoverActivity[] = activities(c).map((one, index) => ({
    index,
    name: one.name,
    devices: one.devices.flatMap((group) => {
      const at = indexOfGroup.get(group);
      return at === undefined ? [] : [at];
    }),
  }));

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
