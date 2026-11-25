/**
 * The One family's send, the Harmony One: the send and its quantity alone, `{0x7D, 0x7C}` naming one device,
 * and no delay variables; a device's power on delay is a bare `0x7C` wait at the end of its on list.
 * `ONE_SENDS` is what the shared composers ask, `Family.sends`: the device composer for a device's lists,
 * the input composer for a send of a composed device, the sequence composer for the configuration's sends and
 * a new one, and the donor input matcher for the one list that sends a command.
 *
 * **The pair is every architecture's send but the Harmony 600, 650 and 700's**, which put the delay step in
 * front of it, section 287: no command opens with that step on the Harmony One, the 525 or the arch 8
 * configuration, `compose.test.ts`. It was also the send a configuration no family serves got, `sendsOf` in the
 * registry, from before plan 007 until plan 013 decision 2, which refuses such a configuration. **The wait at the end of the on list is the Harmony One's**, section
 * 393, and the Harmony 880 and 885's too, so the device half is shared,
 * `shared/sendpair.ts`.
 *
 * Kept here rather than in `shared/devices.ts`, `inputs.ts`, `sequence.ts` and `composecatalogue.ts`, so that no
 * shared module tests a trait, `sendPrelude`, to build or match this shape itself.
 */
import type { DeviceSends, ListBody, SendList, SendShape, TimingBuilt } from '../family.ts';
import type { RecipeSendingValue } from '../../recipe/recipe.ts';
import type { Container, Instruction } from '../../container/gspm.ts';
import { DEVICE_QUANTITY, SEND_INFRARED, stateVariables } from '../../inventory/inventory.ts';
import { ACTION_LIST_INDEX_OPCODE } from '../../container/sections.ts';
import type { ComposeDevice, ComposedDevice } from '../../shared/devices.ts';
import { pairDeviceSends } from '../../shared/sendpair.ts';

/**
 * A device's lists after its sends: none, or where the device states a power on delay, the on list, every
 * step of the on action and then the device's own `0x7C` with the delay in tenths, as Logitech's compiler
 * writes it on eight catalogue devices of eight, findings section 393. It goes
 * straight after the sends. A delay past one quantity byte is not composed: no compile of a One here shows how
 * one is split.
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
 *
 * @privateRemarks
 * R89.
 */
export const ONE_SENDING: readonly RecipeSendingValue[] = ['copies', 'holdMs', 'heldDelayMs', 'heldPaceMs', 'leadInMs'];

/**
 * **Which of a device's delays and repeat counts this family's build writes where a person states them**,
 * `Family.buildsTiming`, each in what the configuration stores and where the catalogue's goes:
 *
 * * the power on delay, the one wait at the end of the device's on list, `oneDevice`: 1 to 255 tenths, one quantity
 *   byte, since no compile of a One here shows a longer wait split, and a wait of none is no wait;
 * * the delay between commands, the quantity every power step's send carries and a sequence's or an activity's step
 *   sends the device at, one byte of tenths, `composeDeviceFor`;
 * * the input delay, the quantity an input's own sends carry, one byte of tenths, `inputPlan`;
 * * the repeat count, from 1, how many times a press sends a code whose family states no count, `cataloguePressRepeats`.
 *
 * **The delay between devices has no place in this build**: Logitech's compiles of a One spell it as the silence a
 * power transition's record opens with, `reference/infrared/sending.md`, and this family's composer opens a power
 * step's record with none, so a person's would land nowhere. The hold delay between devices, the connected app's power
 * on delay, the second repeat count and the flag for an optimised delay between keys are read by no composer.
 *
 * **A device with no power to switch**, `TimingRange.withoutPower`, keeps no place for the power on delay, since
 * nothing runs its on list, and keeps the delay between commands only in what its inputs and states send, since it has
 * no power steps.
 *
 * @privateRemarks
 * R16; R17.
 */
export const ONE_TIMING: TimingBuilt = {
  powerOnDelay: {
    least: 1,
    most: 0xff,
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
  switchOnList: onListOf,
  sendWriter: () => (_list, group, record, amount) => [pair(group, record, amount)],
  sendLists: oneSendLists,
  newSendLists: (_existing, group, code, quantity) => [pair(group, code, quantity)],
  // The pair alone, which calls nothing, so the queue meets a send of a sequence as its two instructions.
  sequenceSendLists: (group, code, quantity) => [pair(group, code, quantity)],
  // Only the named record: the Harmony One's one block copies open with the device's delay between devices
  // rather than with nothing, section 337, which the sequence composer does not compose.
  sequenceRecords: 'named',
  oneBlockCopyRefusal: 'a one block copy is composed on the Harmony 600, 650 and 700 only: the Harmony One\'s '
    + 'open with the device\'s delay between devices, section 337, which this does not compose',
  // The one list that sends `operand` and nothing else but its quantity, which is how a compile names a
  // command, `composeDonorDeviceInputs`.
  donorSendList: (lists, operand) => lists.flatMap((list, at) => (list.length === 2 && list[0]!.opcode === SEND_INFRARED
    && list[0]!.operand === operand && list[1]!.opcode === DEVICE_QUANTITY ? [at] : [])),
};
