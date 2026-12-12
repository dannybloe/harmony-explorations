/**
 * The One family's send, the Harmony One: the send and its quantity alone, `{0x7D, 0x7C}` naming one device,
 * and no delay variables; a device's power on delay is a bare `0x7C` wait at the end of its on list.
 * `ONE_SENDS` is what the shared composers ask, `Family.sends`: the device composer for a device's lists,
 * the input composer for a send of a composed device, the sequence composer for the configuration's sends and
 * a new one, and the donor input matcher for the one list that sends a command.
 *
 * **The pair is every architecture's send but the Harmony 600, 650 and 700's**, which put the delay step in front of
 * it: no command opens with that step on the Harmony One, the 525 or the arch 8 configuration, `compose.test.ts`.
 * **The wait at the end of the on list is the Harmony One's**, and the Harmony 880 and 885's too, so the device half
 * is shared, `shared/sendpair.ts`.
 *
 * Kept here rather than in `shared/devices.ts`, `inputs.ts`, `sequence.ts` and `composecatalogue.ts`, so that no
 * shared module tests a trait, `sendPrelude`, to build or match this shape itself.
 */
import type { DeviceSends, ListBody, PowerStepSpelling, SendList, SendShape, TimingBuilt } from '../family.ts';
import type { RecipeSendingValue } from '../../recipe/recipe.ts';
import type { Container, Instruction } from '../../container/gspm.ts';
import { DEVICE_QUANTITY, SEND_INFRARED, stateVariables } from '../../inventory/inventory.ts';
import { ACTION_LIST_INDEX_OPCODE } from '../../container/sections.ts';
import type { ComposeDevice, ComposedDevice } from '../../shared/devices.ts';
import { pairDeviceSends } from '../../shared/sendpair.ts';
import { ComposeError } from '../../support/refusal.ts';

/**
 * **The most devices a Harmony One takes, 16**, `Family.devicesAtMost`, where Logitech's software allowed 15.
 *
 * The firmware's infrared queue keeps the device of each entry in four bits of its tag, so devices 0 to 15 wait for
 * their own sends and toggle their own codes, and a seventeenth would share both with the first, read in application
 * 3.4 at `0x2706A` (the scan masking each earlier entry's tag with `0x0F`) and `0x20CE6` (the toggle bit, `1 << (tag &
 * 0x0F)`), `reference/remotes/harmony-one/features.md`, "Devices". A device a build of ours composes always takes an
 * infrared group, the next one, since a device with no commands is refused, `composeIrGroup`, so counting devices is
 * counting groups.
 */
export const ONE_DEVICES_AT_MOST = 16;

/**
 * A device's lists after its sends: none, or where the device states a power on delay, the on list, every step of the
 * on action and then the device's own `0x7C` with the delay in tenths, as Logitech's compiler writes it on eight
 * catalogue devices of eight. It goes straight after the sends. A delay past one quantity byte is not composed: no
 * compile of a One here shows how one is split.
 *
 * The lists themselves are `pairDeviceSends` in `shared/sendpair.ts`, since the
 * Harmony 880 and 885 write the same bytes; this family states only its largest wait, the byte's
 * 255, with the refusal it always gave.
 */
function oneDevice(c: Container, group: number, device: ComposeDevice): DeviceSends {
  return pairDeviceSends(c, group, device, 0xff, 'this remote');
}

/**
 * The Harmony One's on list of a composed device: the list its power variable's transition from 0 to 1
 * runs, read off the variable's record, since the One has no delay list for `ComposedDevice` to name.
 */
function onListOf(c: Container, device: ComposedDevice): { on: number } | undefined {
  const record = stateVariables(c).find((one) => one.index === device.variable)?.record;
  const on = record?.values.find((one) => one.from === 0 && one.to === 1);
  return on?.opcode === ACTION_LIST_INDEX_OPCODE ? { on: on.operand } : undefined;
}

/** Every list in the configuration's ordinary send shape: `{0x7D, 0x7C}` naming one device. */
function oneSendLists(c: Container): SendList[] {
  const lists = c.actionLists() ?? [];
  const out: SendList[] = [];
  lists.forEach((body, list) => {
    if (body.length !== 2) return;
    const [send, quantity] = body as [Instruction, Instruction];
    if (send.opcode !== SEND_INFRARED || quantity.opcode !== DEVICE_QUANTITY) return;
    if (send.operand >>> 8 !== quantity.operand >>> 8) return;
    out.push({ list, group: send.operand >>> 8, code: send.operand & 0xff, quantity: quantity.operand & 0xff });
  });
  return out;
}

/** A send and its quantity, the one list a send takes. */
const pair = (group: number, record: number, amount: number): ListBody =>
  [[(group << 8) | record, SEND_INFRARED], [(group << 8) | amount, DEVICE_QUANTITY]];

/** The One family's send, `Family.sends`. */
/**
 * **Which values of how one command is sent this family's build builds**, `Family.buildsSending`: all five the shared
 * composer of a catalogue device's records takes per command, `CommandSending`, the count, the hold, the lead in, and
 * how long a held key waits before it repeats and how fast it then repeats, each a property of the stored code and so
 * of every record built from the command. Every place this family sends a command from sends one of those records, a
 * sequence included, since its sequences send the record a command's key sends, `sequenceRecords` below.
 *
 * **The wait and the pace are the lengths of the record's first block and of its held block**, because the Harmony
 * One's record player steps from the first block to the held block, and from the held block to itself, only at a
 * block's end and only while a key or the touch screen is held, read in its 3.4 firmware,
 * `reference/config-format/infrared-records.md`, "Once, held and tail". Nothing tuned has been heard on a unit.
 */
export const ONE_SENDING: readonly RecipeSendingValue[] = ['copies', 'holdMs', 'heldDelayMs', 'heldPaceMs', 'leadInMs'];

/**
 * The longest delay between devices composed, in tenths of a second: 255, the bound of this family's other waits, the
 * power on delay and the delay between commands, each one quantity byte. The silence itself is words in the record's
 * first block and no byte holds it, so no ceiling is the firmware's; Logitech's catalogue devices on the One's compiles
 * state 1, 5 or 10. Ours, taken so that a value nobody meant, a delay in milliseconds given as tenths, is refused
 * rather than played for minutes.
 */
const ONE_LONGEST_INTER_DEVICE = 0xff;

/** Microseconds in a tenth of a second, the unit the delay between devices is stated in. */
const US_PER_TENTH = 100000;

/**
 * **How the Harmony One spells a power step**, `SendShape.powerStep`: where the document states the device's delay
 * between devices, every power step's record opens with that silence, the long press version included, as Logitech's
 * compiles of a One open every record a power transition sends with the catalogue's delay between devices, 8 of 8
 * catalogue devices of three compiles, `reference/infrared/sending.md`, "How Logitech's compiler spells a block". The
 * quantity stays the composer's, the device's inter key delay.
 *
 * **Where the document states none, the default**: no silence in front, the shape every build of this family gave a
 * power step before, so a document stating no delay between devices builds the bytes it built. A delay of 0 is that same
 * shape. Whether a device misses a power code sent without the silence is not known.
 */
function onePowerStep(device: ComposeDevice): PowerStepSpelling | undefined {

  if (device.interDeviceDelayStated !== true) return undefined;

  const tenths = device.interDeviceDelay ?? 0;
  if (!Number.isInteger(tenths) || tenths < 0 || tenths > ONE_LONGEST_INTER_DEVICE) {
    throw new ComposeError(`a delay between devices of ${tenths} tenths is not composed for the Harmony One: 0 to ${ONE_LONGEST_INTER_DEVICE}`);
  }

  return { leadInUs: tenths * US_PER_TENTH };

}

/**
 * **Which of a device's delays and repeat counts this family's build writes where a person states them**,
 * `Family.buildsTiming`, each in what the configuration stores and where the catalogue's goes:
 *
 * * the power on delay, the one wait at the end of the device's on list, `oneDevice`: 1 to 255 tenths, one quantity
 *   byte, since no compile of a One here shows a longer wait split, and a wait of none is no wait;
 * * the delay between commands, the quantity every power step's send carries and a sequence's or an activity's step
 *   sends the device at, one byte of tenths, `composeDeviceFor`;
 * * the input delay, the quantity an input's own sends carry, one byte of tenths, `inputPlan`;
 * * the repeat count, from 1, how many times a press sends a code whose family states no count, `cataloguePressRepeats`;
 * * the delay between devices, the silence every power step's record opens with, `onePowerStep`: 0 to 255 tenths,
 *   where the catalogue's goes nowhere, so only a person's is built.
 *
 * The hold delay between devices, the connected app's power on delay, the second repeat count and the flag for an
 * optimised delay between keys are read by no composer.
 *
 * **A device with no power to switch**, `TimingRange.withoutPower`, keeps no place for the power on delay, since
 * nothing runs its on list, nor for the delay between devices, since it has no power steps to open with it, and keeps
 * the delay between commands only in what its inputs and states send.
 */
export const ONE_TIMING: TimingBuilt = {
  powerOnDelay: {
    least: 1,
    most: 0xff,
    withoutPower: 'nowhere',
  },
  interDeviceDelay: {
    least: 0,
    most: ONE_LONGEST_INTER_DEVICE,
    withoutPower: 'nowhere',
  },
  interKeyDelay: {
    least: 0,
    most: 0xff,
    withoutPower: 'inputs',
  },
  inputDelay: { least: 0, most: 0xff },
  pressMinRepeats: { least: 1 },
};

export const ONE_SENDS: SendShape = {
  listsPerSend: 1,
  device: oneDevice,
  powerStep: onePowerStep,
  switchOnList: onListOf,
  sendWriter: () => (_list, group, record, amount) => [pair(group, record, amount)],
  sendLists: oneSendLists,
  newSendLists: (_existing, group, code, quantity) => [pair(group, code, quantity)],
  // The pair alone, which calls nothing, so the queue meets a send of a sequence as its two instructions.
  sequenceSendLists: (group, code, quantity) => [pair(group, code, quantity)],
  // Only the named record: the Harmony One's one block copies open with the device's delay between devices
  // rather than with nothing, which the sequence composer does not compose.
  sequenceRecords: 'named',
  oneBlockCopyRefusal: 'a one block copy is composed on the Harmony 600, 650 and 700 only: the Harmony One\'s '
    + 'open with the device\'s delay between devices, which this does not compose',
  // The one list that sends `operand` and nothing else but its quantity, which is how a compile names a
  // command, `composeDonorDeviceInputs`.
  donorSendList: (lists, operand) => lists.flatMap((list, at) => (list.length === 2 && list[0]!.opcode === SEND_INFRARED
    && list[0]!.operand === operand && list[1]!.opcode === DEVICE_QUANTITY ? [at] : [])),
};
