/**
 * The no screen family's send, the Harmony 300 and 350: one list per send of three instructions, the timers
 * cancelled, the send and its quantity, `{0x07 FFFB, 0x7D, 0x7C}` naming one device; and a device's power on
 * delay as bare `0x7C` waits at the end of its on list, in waits of at most ten seconds each. `NO_SCREEN_SENDS`
 * is what a shared composer asks, `Family.sends`.
 *
 * **What it rests on.** Every one of the 250 send lists of Logitech's compile of the Harmony 350 test setup is
 * that shape, one per infrared record, and on the Harmony 300 and 350 configurations read before it the plain
 * pair is a second shape beside it, section 278: so the cancel is this compile generation's, and the plain pair
 * is not composed. Why a send cancels the timers is not read; a device key's press starts two timers that switch
 * its pin, `keys.ts`, and a send stops them. The waits: the Knoll's 250 tenths are three, 100, 100 and 50, and
 * the 170 of the configuration the remote arrived with are 100 and 70, `reference/architectures/harmony-300-350/memory.md` "A
 * device's power on delay"; every other device's is one wait of 100 or less.
 *
 * Only the device composer's half is built. What the shared input composer asks is refused for good, since this
 * family's inputs are the activity's and are composed by it, `activity.ts`; what the sequence composer asks is
 * refused, since no compile of this family holds a sequence.
 */
import type { DeviceSends, SendShape, TimingBuilt } from '../family.ts';
import type { RecipeSendingValue } from '../../recipe/recipe.ts';
import type { Container } from '../../container/gspm.ts';
import { ComposeError } from '../../shared/core.ts';
import type { ComposeDevice } from '../../shared/devices.ts';
import { powerOnList, sendList, writerOf } from './lists.ts';

// The waits live in `lists.ts` with the power on list's writer, so that the writer and the attribution that reads it
// back share one module; they are still the send's, and named from here.
export { POWER_ON_WAIT_MAX, powerOnWaits } from './lists.ts';

/**
 * A device's lists: one send list per record, `{0x07 FFFB, 0x7D, 0x7C}` with the send's quantity, then, where the
 * device states a power on delay, the on list, every step of the on action and then the waits, which is what its
 * power variable runs going from 0 to 1, as Logitech's compile writes it on every device of the test setup.
 */
function noScreenDevice(c: Container, group: number, device: ComposeDevice): DeviceSends {
  const delay = device.powerOnDelay;
  return {
    container: c,
    lay(firstList, sends, onCalls) {
      // Each list through its writer in `lists.ts`, which the attribution reads the same lists back with.
      const bodies = sends.map((one) => writerOf(sendList(group, one.record, one.quantity)));
      const after = firstList + sends.length;
      if (delay === undefined) return { bodies, next: after, switchOn: undefined, described: () => ({}) };
      bodies.push(writerOf(powerOnList(onCalls, group, delay)));
      return { bodies, next: after + 1, switchOn: after, described: () => ({}) };
    },
  };
}

/** A sequence's refusal: no compile of this family holds one, so nothing says what Logitech's would be. */
const noSequence = (): never => {
  throw new ComposeError('a sequence is not composed for the Harmony 300 and 350: no compile of theirs read holds one');
};

/** A refusal for a shared composer's question this family answers in a composer of its own. */
const notThis = (what: string) => (): never => {
  throw new ComposeError(`${what} is not how the Harmony 300 and 350 are composed: the activity composes their inputs, `
    + 'composeNoScreenActivity');
};

/**
 * **Which values of how one command is sent this family's build builds**, `Family.buildsSending`: the count, and how
 * long a held key waits before it repeats and how fast it then repeats, of the five the shared composer of a catalogue
 * device's records takes per command, `CommandSending`. These remotes send a device's digits, through the number
 * sender, and Watch TV's input commands as one block copies, the record's first block less its opening silence and
 * with no held block, `activity.ts` and `digits.ts`, made from a plan of the device that carries the person's values. A
 * copy holds no lead in, so a lead in would not reach those sends, and a command held for a time has no held block to
 * copy from, which the copy's composer refuses, so the hold and the lead in are not built here and every build refuses
 * a document stating either, `VERSION_TWO`.
 *
 * **The wait and the pace are the lengths of the record's first block and of its held block**, as on the Harmony One
 * and the 600, 650 and 700, because this family's record player steps the same way: at the end of every block, and
 * only there, it looks at a flag its caller sets while one of the keypad's four sense lines is low, and steps from the
 * first block to the held one while a key is down and from the held block to itself, read in the Harmony 350's 1.4
 * application, `reference/config-format/infrared-records.md`, "Once, held and tail". A copy carries the first block's
 * length, so a longer wait makes a digit or an input sent as a copy that much longer, and no pace, having no held
 * block. Nothing tuned has been heard on a unit.
 *
 * @privateRemarks
 * R89.
 */
export const NO_SCREEN_SENDING: readonly RecipeSendingValue[] = ['copies', 'heldDelayMs', 'heldPaceMs'];

/**
 * **Which of a device's delays and repeat counts this family's build writes where a person states them**,
 * `Family.buildsTiming`, each in what the configuration stores and where the catalogue's goes:
 *
 * * the power on delay, the waits at the end of the device's on list, `noScreenDevice`, and Watch TV's one wait after
 *   a toggle device, `activity.ts`: 1 to 255 tenths, since the activity's copy is one quantity byte and a wait of none
 *   is no wait;
 * * the delay between commands, the quantity every power step's send carries, one byte of tenths, `composeDeviceFor`;
 *   a device Watch TV puts on an input by a code of its own is measured at 100 ms alone, so another value there is
 *   refused, `noScreenKeyDelayRefusals`;
 * * the repeat count, from 1, how many times a press sends a code whose family states no count, `cataloguePressRepeats`.
 *
 * **The delay between devices and the input delay have no place here**: the device composer keeps no variable for the
 * one, `noScreenDevice`, and Watch TV's input sends wait a tenth whatever the input delay, `activity.ts`. The hold delay
 * between devices, the connected app's power on delay, the second repeat count and the flag for an optimised delay
 * between keys are read by no composer.
 *
 * **A device with no power to switch keeps a place for neither delay**, `TimingRange.withoutPower`: nothing runs its on
 * list and it has no power steps, which is where the two go.
 *
 * @privateRemarks
 * R16; R17.
 */
export const NO_SCREEN_TIMING: TimingBuilt = {
  powerOnDelay: {
    least: 1,
    most: 0xff,
    withoutPower: 'nowhere',
  },
  interKeyDelay: {
    least: 0,
    most: 0xff,
    withoutPower: 'nowhere',
  },
  pressMinRepeats: { least: 1 },
};

/** The no screen family's send, `Family.sends`. */
export const NO_SCREEN_SENDS: SendShape = {
  listsPerSend: 1,
  device: noScreenDevice,
  // The shared input composer's two questions: its inputs send whole records after the input delay and reset after
  // the power on, where this family's are the activity's, one block copies after a tenth, `activity.ts`.
  switchOnList: notThis('A device\'s inputs through the shared input composer'),
  sendWriter: notThis('A device\'s inputs through the shared input composer'),
  sendLists: noSequence,
  newSendLists: noSequence,
  sequenceRecords: 'named',
  // A sequence's copies, not the favourite channels': those are the digits' one block copies, which the number
  // sender calls and `favourites.ts` composes. This said the digit copies were sent by
  // nothing until a compile with favourites showed its number sender calling them; on a device without favourites
  // nothing does.
  oneBlockCopyRefusal: 'a sequence\'s one block copy is not composed for the Harmony 300 and 350, since no sequence '
    + 'is; the digit copies their favourite channels send are composed with the channels',
};
