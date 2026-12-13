/**
 * A sequence: several commands and pauses run from one key or one screen item, composed.
 *
 * **What a sequence is to somebody holding the remote.** In Logitech's software a sequence is a named,
 * ordered list of steps that belongs to an activity, each step either a command to one device or a
 * wait of some seconds, and a key or a button on the screen can run it: "Netflix" might be the set top
 * box's 2, 0, 0, Red, Red and then five seconds. Their schema states it whole, `Sequence` holding
 * `Actions`, `Name` and `SequenceId`, the actions being `ButtonCommandAction` and `ButtonDelayAction`,
 * `reference/logitech/data-model/model.md`.
 *
 * **What it compiles to, read off the four compiles that hold one**, the spare Harmony One's account after
 * two were authored, `one_spare_20260830` and the three protocol campaign compiles, against a capture of
 * the same two sequences' steps taken from a second account record:
 *
 * * **one action list**, each command step a `0x7F` call of that command's send list and each pause step
 *   a `0x7C` per device of the activity, carrying the wait in tenths of a second;
 * * every distinct command gets **one** send list, shared by every step and every copy that sends it,
 *   `{0x7D, 0x7C}` with the device's **inter key delay** as the quantity: the 16 set top box lists a
 *   step calls are all 2 where the same box's device mode keys carry 1, and the account states its
 *   inter key delay as 200 milliseconds, the television's and the receiver's as 100, whose lists carry
 *   1. That box is the only separating device in the sequences;
 * * **the record a command sends is one of its own**, a single block record with no held block, where
 *   the key for the same command sends a two block one: the compile added one per command it lacked,
 *   six for the set top box and one each for the television and the receiver. Over the whole
 *   configuration every list sending a record of two or more blocks carries 1, 380 of them, and every
 *   list carrying anything else sends a single block one, so the quantity may belong to the record's
 *   shape rather than to the sequence. The single block lists are not uniform: the receiver's carry 10
 *   on 19 and 1 on 10, so they do not all carry the inter key delay either. **On the Harmony One this
 *   composer makes no record**: it sends the record the caller names, since a One's copy opens with the
 *   device's delay between devices, which nothing here composes. On the Harmony 600, 650
 *   and 700 it makes the copy Logitech makes, `ComposeSequence.records`;
 * * the pause names **the activity's devices**, not the device the neighbouring step sends to: the
 *   Netflix sequence sends to the set top box alone and its one pause names all three devices. **Ours names
 *   one more kind**: every device a command of the sequence sends to that the activity does not hold, after
 *   the activity's, `sequencePauseGroups`. Logitech's editor offers only the activity's devices, so no compile
 *   shows one; a pause that leaves such a device out does not hold it, and on a Harmony 600 a Kodi's Stop went
 *   out 335 ms after its Menu across a pause of half a second;
 * * a pause is never merged with the next one, and a pause at the end is kept;
 * * one list **per binding**: a screen item's list opens with the beeper every Harmony One screen item
 *   opens with, plus that page's second copy; a key's list does not.
 *
 * **On a Harmony 600, 650 or 700 one thing here is carried over from the Harmony One and unconfirmed**,
 * and this module names it rather than hiding it: `ARCH14_INFERRED` lists it for a caller and a report to
 * quote. The rest is seen in Logitech's compile of a sequence on the Harmony 650, `h650_sequence_config`, and
 * in its compile of the 650's test setup.
 *
 * **The remote runs that form**: on a Harmony 650, one sequence on Red sent its three codes
 * with the 2 and 20 second pauses between them, and a key pressed during the pause was held until the
 * pause ended, since a pause holds every device of the activity. That is the firmware executing the form;
 * **Logitech's compiler writes the same form**, with one difference the Harmony One already
 * showed: each command goes out as a single block record of its own, not the record the key sends, which
 * carries a held block too. **This composer sends the same record**: the
 * command's one block copy, the first block with its opening silence dropped, the group's own where the
 * compile already holds one and a record appended to the group where it does not. Composed again that
 * way, the Radio item of the 650's test setup stores what Logitech's compile of the same setup stores,
 * block for block, and the sequence of `h650_sequence_config` stores what theirs does, with the one copy it
 * lacked made.
 *
 * **What does not depend on any of that is the refusal.** Every list composed here, and every list in
 * the configuration that results, goes through `assertQueueFits`: a sequence is spooled
 * into the remote's forty instruction action queue whole, so a long one with many pauses on a three
 * device activity fills the ring and the remote silently drops the rest. Logitech's own editor allows
 * 25 steps, and a 25 step sequence of 11 commands and 14 pauses on a three device activity is
 * 11 + 14 * 3 = 53 instructions in one list, within the step limit their editor states; no such
 * sequence has been compiled, and the remote would drop what does not fit. So this composer refuses by the queue and never by a step count. The one sequence that hung a Harmony One
 * peaked at 35 of the 40, under the ceiling, so passing this rail is not a promise the remote copes:
 * the softer bound is a decision nobody has taken.
 */
import { SCREEN_ITEM_BEEP } from '../inventory/inventory.ts';
import { familyOf, sendsOf, traitsOf } from '../families/registry.ts';
import type { Container, Instruction } from '../container/gspm.ts';
import { parse } from '../container/gspm.ts';
import { ACTION_LIST_TABLE_SLOT, IR_TABLE_SLOT, archSlot } from '../container/gspm.ts';
import { STATE_WRITE_BASE } from '../container/actions.ts';
import { ACTION_LIST_INDEX_OPCODE, HANDLER_TAG_ENTER, handlerSets, taggedList } from '../container/sections.ts';
import {
  DEVICE_QUANTITY,
  KEY_EVENT_PRESS,
  KEY_EVENT_SHIFT,
  SCAN_CODE_MASK,
  deviceVariables,
  infraredGroupsPerList,
  stateVariables,
} from '../inventory/inventory.ts';
import {
  IR_HEADER_BASE, IR_HEADER_GROUP, IR_PULSE_MARK, irBlockLength, irBuildRecord, irCarrier,
  irGroupCount, irGroups, irHeaderPointers, irRecordStart,
} from '../infrared/ir.ts';
import { assertQueueFits, queueRun, runOver } from '../container/queue.ts';
import type { ListBody, SendShape } from '../families/family.ts';
import { ComposeError, appendActionLists, restamped } from './compose.ts';
import { relocate } from '../edit/relocate.ts';
import { Writer } from '../container/emit.ts';
import { EditError } from '../edit/edit.ts';
import { sameBytes } from '../support/bytes.ts';
import type { Edit } from '../edit/edit.ts';

export { SCREEN_ITEM_BEEP };

/**
 * The longest wait one pause step can carry: the operand's low byte, in tenths of a second, so 25.5
 * seconds. Logitech's own editor stops at 20, which their compiler wrote as one instruction of 200 on
 * the Harmony One. A longer wait is two pause steps, which is what a person does in their editor too.
 */
export const PAUSE_TENTHS_MAX = 0xff;

/**
 * What a caller and a report should know is carried over from the Harmony One rather than seen.
 *
 * **One is left.** Logitech's compile of one sequence on a
 * Harmony 650, `h650_sequence_config`, has the list shape, the pause's devices in the activity's order, and a
 * 20 second wait as one `0x7C` of 200 per device, exactly as this composes them, so those three left the
 * list. Their compile of the test setup, `h650_test_config_clean`, binds Radio to a screen item, and its list
 * is the key copy's body with no beeper, so the screen copy left too. Still unseen: the send's quantity,
 * since the one device both sequences send to, the KPN box, states an inter key delay of 100 ms on the
 * account, and so carries 1 either way.
 */
export const ARCH14_INFERRED: readonly string[] = [
  "a command's send carries the device's inter key delay, as on the Harmony One; on arch 14 Logitech gives that "
    + 'amount to power steps and to some digit copies, and most commands a list at 1',
];

/** One step of a sequence, in the order a person authored it. */
export type SequenceStep =
  /** Send one command: the device's infrared group and the record number within it. */
  | { readonly send: { readonly group: number; readonly code: number } }
  /** Wait, in tenths of a second, 1 to `PAUSE_TENTHS_MAX`. Logitech's editor states whole seconds. */
  | { readonly pause: number }
  /**
   * Run a list the configuration holds already, by its number in base slot 10: one call. What an activity's extra
   * step running one of the activity's own sequences is, a call of a copy of that sequence's list, which no compile of
   * Logitech's has been read holding, so it is ours and not measured on a unit. In `sequenceQueuePeak`, before any list
   * exists, the number names one of `SequenceQueueOptions.called` instead.
   */
  | { readonly call: number };

/** Which kind of binding a copy of the list is for, since the two differ by the screen's beeper. */
export type SequenceCopy = 'key' | 'screen';

export interface ComposeSequence {
  readonly steps: readonly SequenceStep[];
  /**
   * The infrared groups a pause names, in the order it names them: the activity's devices, which
   * `activityPauseGroups` reads off the activity's start. Taken from the caller because the rule is
   * measured on one activity, in four compiles, see that function. **A group a command of the steps sends to is
   * added after them where it is not among them**, `sequencePauseGroups`, so a caller cannot leave a device the
   * sequence sends to unheld; a device reached only through a `call` step is the caller's to name here, since the
   * composer does not read whose codes a called list sends.
   */
  readonly pauseGroups: readonly number[];
  /**
   * Each sent device's inter key delay in tenths of a second, keyed by infrared group, which is the
   * quantity a sequence's send carries. Logitech's catalogue and account state it per device, in
   * milliseconds, and it varies, 100 to 500 on the one account measured, so there is no default: a
   * group a step sends to and this does not name is refused. For a device composed from the catalogue
   * it is `interKeyDelay` of `catalogueDevicePower`'s answer, already in tenths, which is the
   * amount Logitech's arch 14 compiles give every power step of such a device.
   */
  readonly interKeyDelays: Readonly<Record<number, number>>;
  /**
   * One list per binding, Logitech's convention on the Harmony One: a key's copy is the body and a
   * screen item's opens with the beeper there. A screen binding also needs its page's second copy,
   * which is a second `'screen'` here. One key copy when omitted.
   */
  readonly copies?: readonly SequenceCopy[];
  /**
   * Which record a command step sends. `'copy'`, Logitech's way on the Harmony 600, 650 and 700 and the
   * default there: the named record's **one block copy**, its first block with the opening
   * silence dropped and no held block, the group's own where it has one and a new record where it does
   * not. `'named'` sends the record the caller names, which is
   * what the sequence written to the bench 650 sent.
   *
   * On the Harmony One only `'named'`: its copies open with the device's delay between devices rather
   * than with nothing, which this does not compose, so `'copy'` is refused there.
   */
  readonly records?: SequenceRecords;
}

/** How a command step chooses its record, `ComposeSequence.records`. */
export type SequenceRecords = 'copy' | 'named';

export interface ComposedSequence {
  bytes: Uint8Array;
  /** The base slot 10 list of each copy, in `copies`' order. What a binding names. */
  lists: number[];
  /** The send list each distinct command resolved to, keyed `group:code` by the record the caller named. */
  sendLists: Map<string, number>;
  /** Which of those were appended because the configuration had no send list for that command. */
  created: number[];
  /**
   * The record each distinct command sends, keyed `group:code` by the record the caller named: the
   * same code under `'named'`, its one block copy under `'copy'`.
   */
  sent: Map<string, number>;
  /** The one block copies appended because the group had none, as `group:code` of the new record. */
  recordsCreated: string[];
  /** The deepest the action queue gets running any copy, out of `ACTION_QUEUE_INSTRUCTIONS`. */
  peak: number;
}

/** What a one block copy is made of: the bytes of its one block per pointer group, and the header fields it keeps. */
export interface CopyRecord {
  blocks: Uint8Array[];
  periodNs: number;
  spare: number;
}

/** A block's bytes, its terminating zero included, or undefined where it does not close. */
function blockBytes(c: Container, address: number): Uint8Array | undefined {
  const off = c.blobOffsetOf(address);
  const length = irBlockLength(c, address);
  return off === undefined || length === undefined ? undefined : c.blob.subarray(off, off + length);
}

/**
 * The record a sequence sends for one command on the Harmony 600, 650 and 700: the code of its one
 * block copy in the same group where there is one, or what a new copy would hold where there is not.
 *
 * **The copy is the first block with its opening silence dropped and nothing else**, for the copies a
 * configuration already carries and for the ones a compile adds for a sequence: on
 * the KPN box of the Harmony 650's test setup, 11 of 38 two block records have one, each the record's
 * first block less its two words of 50 ms silence, at the same carrier, no held block and no tail, and
 * none has two. A named record that already has no held block is sent as it is: it is a copy, or a power
 * step's own record, and nothing here makes a copy of a copy.
 *
 * **A record of two pointer groups gets a copy of two**: a toggling code's
 * record holds the code as stated and with its toggle bit flipped, and Logitech's copy of one holds each
 * group's first block less its silence, no held block and no tail, in both groups. Measured on the Harmony
 * 700's power hold compiles, 32 copies, and another owner's Harmony 650 configuration, 12; every one of
 * them has a source record in its group whose two groups give its two blocks. A record with a tail, a code
 * naming a release group, is still refused: no compile here shows a copy of one.
 *
 * **The Harmony 350's digit copies are the same rule**: the ten copies of the KPN's
 * digits Logitech's compile of the Harmony 350 test setup holds, which its favourite channels send, are each
 * the catalogue digit's composed first block less its opening silence, no held block and no tail,
 * `packages/config/test/families/harmony-300-350/noscreen.test.ts`. So the favourite channel composer of the no screen family asks this
 * too, with a record list that holds the device's group and the catalogue's records after it.
 */
export function oneBlockCopy(
  c: Container, records: readonly number[], code: number,
): { code: number } | { copy: CopyRecord } {
  const address = records[code] as number;
  const pointers = irHeaderPointers(c, address);
  const groups = irGroupCount(c, address);
  if ((pointers[1] ?? 0) === 0) return { code };
  const firsts = Array.from({ length: groups }, (_, g) => pointers.slice(3 * g, 3 * g + 3));
  if (groups > 2 || firsts.some(([once = 0, , tail = 0]) => tail !== 0 || once === 0)) {
    throw new ComposeError(`code ${code}'s record is not one or two groups of a first and a held block, `
      + 'which is the only record a copy has been measured for');
  }
  // The opening silence is every space word before the first mark: two words of 50 ms on every two
  // block record of the Harmony 650 measured, `COMPILED_LEAD_IN_US`.
  const unled = (once: number): Uint8Array => {
    const first = blockBytes(c, once);
    if (first === undefined) throw new ComposeError(`code ${code}'s first block does not close`);
    let lead = 0;
    while (2 * lead + 2 < first.length) {
      const word = (first[2 * lead] as number) | ((first[2 * lead + 1] as number) << 8);
      if ((word & IR_PULSE_MARK) !== 0) break;
      lead += 1;
    }
    return first.slice(2 * lead);
  };
  const blocks = firsts.map(([once = 0]) => unled(once));
  const carrier = irCarrier(c, address);
  if (carrier === undefined || carrier.onNs !== carrier.periodNs >> 1) {
    throw new ComposeError(`code ${code}'s carrier is not one this can copy`);
  }
  const start = irRecordStart(c, address);
  const spare = start === undefined ? undefined : c.blob[c.blobOffsetOf(start) ?? -1];
  if (spare === undefined) throw new ComposeError(`code ${code}'s record has no header`);
  // The group's own copy, the lowest where there were several: none of the KPN box's has two.
  const copy = { blocks, periodNs: carrier.periodNs, spare };
  const found = copyIndex(c, records, copy);
  if (found >= 0) return { code: found };
  return { copy };
}

/**
 * **The first of `records` that is `copy`**: in each of its pointer groups a first block of the same bytes and no held
 * block and no tail, at the same carrier; -1 where none is. The search `oneBlockCopy` makes for a group's own copy.
 */
export function copyIndex(c: Container, records: readonly number[], copy: CopyRecord): number {

  return records.findIndex((other) => {
    if (irGroupCount(c, other) !== copy.blocks.length) return false;
    const its = irHeaderPointers(c, other);
    return copy.blocks.every((block, g) => {
      const [o = 0, h = 0, t = 0] = its.slice(3 * g, 3 * g + 3);
      if (h !== 0 || t !== 0 || o === 0) return false;
      const bytes = blockBytes(c, o);
      return bytes !== undefined && sameBytes(bytes, block);
    }) && irCarrier(c, other)?.periodNs === copy.periodNs;
  });

}

/**
 * **A record with no held block as the copy it already is**, each pointer group's first block as it stands, its carrier
 * and its header's spare byte, so that it can be appended to a group, `appendCopyRecord`, and sends what it sent. Where
 * `oneBlockCopy` makes a copy of a record that has a held block, this carries one that has none, which a device kept on
 * the codes a remote stored holds for every command its compile sent as a copy: the Harmony 350's inputs, whose stored
 * code is the copy, `composeNoScreenActivity`. Refused, as there, for a record with a tail or more than two groups, and a
 * carrier this cannot copy.
 */
export function recordAsCopy(c: Container, address: number): CopyRecord {

  const pointers = irHeaderPointers(c, address);
  const groups = irGroupCount(c, address);
  const firsts = Array.from({ length: groups }, (_, g) => pointers.slice(3 * g, 3 * g + 3));

  if (groups > 2 || firsts.some(([once = 0, held = 0, tail = 0]) => once === 0 || held !== 0 || tail !== 0)) {
    throw new ComposeError('a record carried as a copy is one or two groups of a first block alone');
  }

  const blocks = firsts.map(([once = 0]) => {
    const block = blockBytes(c, once);
    if (block === undefined) throw new ComposeError('a record carried as a copy has a first block that does not close');
    return block;
  });

  const carrier = irCarrier(c, address);
  if (carrier === undefined || carrier.onNs !== carrier.periodNs >> 1) {
    throw new ComposeError('a record carried as a copy has a carrier this cannot copy');
  }

  const start = irRecordStart(c, address);
  const spare = start === undefined ? undefined : c.blob[c.blobOffsetOf(start) ?? -1];
  if (spare === undefined) throw new ComposeError('a record carried as a copy has no header');

  return { blocks, periodNs: carrier.periodNs, spare };

}

/**
 * Append one record to an existing infrared group: its one block and its header where `composeIrGroup`
 * puts a new group's, immediately below base slot 5's table, and one more entry in the group's array.
 *
 * **Two relocations, in an order where nothing the census cannot see ever moves.** The array entry
 * first, holding for now the address of the group's first record, so the second relocation's census
 * reads a whole container; then the hole for the block and the header above every group array, so the
 * entry just written stays where it is; then the entry is pointed at the new header. The other way
 * round, the header would sit in unreferenced bytes while the array grew beneath it, and the census
 * would move it without rewriting the addresses inside it.
 *
 * Logitech's compiler puts a copy among the group's own records and numbers it in among them, renumbering
 * every later code of that group; this appends it, so its code is the group's old count and no other
 * code moves. Both send the same bytes.
 *
 * **Where the block and the header go is the caller's to say, `recordsAt`**, and below the table by default.
 * The Harmony 300 and 350 keep their section table's own sections right above base slot 5's table, the clock
 * record directly below it, so a hole there would land inside the clock record's extent; their records go
 * where `fillIrGroup` puts a group's, where the group arrays begin. Below the
 * arrays the new entry moves up with them, so the entry is found again by reading the group's array after the
 * hole is made, which is the same place as before wherever the hole is above it.
 */
export function appendCopyRecord(
  c: Container, group: number, copy: CopyRecord, recordsAt?: (c: Container) => number,
): { bytes: Uint8Array; code: number } {
  const slot = archSlot(c.architecture as number, IR_TABLE_SLOT);
  const before = (irGroups(c) ?? [])[group];
  if (before === undefined) throw new ComposeError(`there is no infrared group ${group}`);
  const code = before.addresses.length;
  // A send names its record in the operand's low byte.
  if (code > 0xff) throw new ComposeError(`group ${group} already holds ${code} records, and a send names 256`);
  const end = before.start + before.length;
  const holder = before.addresses[0] as number;
  const grown = relocate(c, end, 3);
  const holderLands = c.blobOffsetOf(holder) ?? 0;
  grown.bytes.set(new Writer(3).u24(holderLands >= end ? holder + 3 : holder).bytes, end);
  grown.bytes.set(new Writer(2).u16(code + 1).bytes, before.start + 1);
  const middle = parse(restamped(grown.bytes));

  const table = middle.pointerArrayAt(slot);
  if (table === undefined) throw new ComposeError('base slot 5 does not read as a group table');
  const at = recordsAt === undefined ? table.start : recordsAt(middle);
  if (recordsAt === undefined && end + 3 > at) throw new ComposeError(`group ${group}'s array does not sit below base slot 5's table`);
  // The blocks, one per pointer group in group order, then the header naming each as its group's first.
  const headerLength = IR_HEADER_BASE + IR_HEADER_GROUP * copy.blocks.length;
  const blocksLength = copy.blocks.reduce((n, block) => n + block.length, 0);
  const second = relocate(middle, at, blocksLength + headerLength);
  const base = middle.flashBase + at;
  const offsets = copy.blocks.map((_, g) => copy.blocks.slice(0, g).reduce((n, block) => n + block.length, 0));
  const record = irBuildRecord({
    periodNs: copy.periodNs, start: base + blocksLength,
    pointers: offsets.flatMap((offset) => [base + offset, 0, 0]), spare: copy.spare,
  });
  copy.blocks.forEach((block, g) => second.bytes.set(block, at + offsets[g]!));
  second.bytes.set(record.bytes, at + blocksLength);
  // The entry moved up with everything at or above the hole when the hole is below it.
  const entryAt = at <= end ? end + blocksLength + headerLength : end;
  second.bytes.set(new Writer(3).u24(record.pointer).bytes, entryAt);
  const bytes = restamped(second.bytes);
  if ((irGroups(parse(bytes)) ?? [])[group]?.addresses[code] !== record.pointer) {
    throw new ComposeError(`group ${group}'s new record does not read back where it was put`);
  }
  return { bytes, code };
}

/**
 * **The devices a pause of `steps` holds, as infrared groups**: `held`, in its order, the activity's devices as the
 * caller states them; then every group a command of `steps` sends to that `held` does not name, in the order its first
 * command comes.
 *
 * **Why the second part, which no compile of Logitech's holds.** A `0x7C` holds back only the next code to the device
 * it names, since the remote's send queue is ordered per device, `reference/config-format/actions.md`, "What the delay
 * delays". Logitech's editor offers a sequence only the activity's own devices, so a pause naming those holds every
 * device the sequence sends to. A document may send to any device of the setup, and a pause that leaves such a device
 * out holds nothing for it: on a Harmony 600 a sequence of a Kodi's Menu, a pause of half a second and its Stop, the
 * Kodi outside the activity, sent the Stop 335 ms after the Menu. Adding the device keeps the pause a pause for every
 * command of the sequence.
 *
 * **Why after the activity's and not in step order**: a sequence that sends to the activity's devices alone keeps the
 * pause Logitech's compiles hold, device for device, and the takeover's reader reads a run of one wait over several
 * devices as one pause whatever devices it names. The same on every family that composes a sequence, the Harmony One's
 * and the Harmony 600, 650, 665 and 700's, since the per device queue is read on both.
 *
 * A `call` step's codes are not seen here, since no list exists yet when the steps are counted; the caller that knows
 * them puts their devices in `held`, as the build from a document does for an activity's extra steps.
 */
export function sequencePauseGroups(held: readonly number[], steps: readonly SequenceStep[]): number[] {

  const groups = [...held];

  for (const step of steps) {
    if ('send' in step && !groups.includes(step.send.group)) groups.push(step.send.group);
  }

  return groups;

}

/**
 * The body of a sequence list, given each command's send list: no container, so the rule can be
 * scored on its own and the composer below cannot drift from it. A pause names `pauseGroups` and every other device a
 * command of `steps` sends to, `sequencePauseGroups`.
 */
export function sequenceBody(
  steps: readonly SequenceStep[],
  sendList: (group: number, code: number) => number,
  pauseGroups: readonly number[],
): Instruction[] {
  // The devices each pause names, worked out once for the whole list: a pause holds the device of a command that comes
  // before it as well as after it, as Logitech's pause holds every device of the activity wherever it stands.
  const held = sequencePauseGroups(pauseGroups, steps);
  const body: Instruction[] = [];
  for (const step of steps) {
    if ('send' in step) {
      body.push({ opcode: ACTION_LIST_INDEX_OPCODE, operand: sendList(step.send.group, step.send.code) });
      continue;
    }
    if ('call' in step) {
      body.push({ opcode: ACTION_LIST_INDEX_OPCODE, operand: step.call });
      continue;
    }
    const tenths = step.pause;
    if (!Number.isInteger(tenths) || tenths < 1 || tenths > PAUSE_TENTHS_MAX) {
      throw new ComposeError(`a pause is 1 to ${PAUSE_TENTHS_MAX} tenths of a second, not ${tenths}`);
    }
    if (held.length === 0) throw new ComposeError('a pause names the activity\'s devices and none were given');
    // One per device, in the caller's order, never merged with a neighbour: the Harmony One compile
    // wrote its 3 and 20 second pauses as two runs back to back. Interleaving the devices is also what
    // keeps the firmware's fold rule from collapsing the two into the larger: the fold
    // compares a new quantity only with the queue's last entry, which here names another device.
    for (const group of held) body.push({ opcode: DEVICE_QUANTITY, operand: (group << 8) | tenths });
  }
  return body;
}

/**
 * **The deepest the action queue gets running a sequence's list, worked out before anything is composed**: the list
 * `composeSequence` makes for `steps`, written by the composer's own `sequenceBody`, and for each distinct command the
 * lists a send of it runs through, the family's `SendShape.sequenceSendLists`, run by the queue's own model, `runOver`,
 * which is what `assertQueueFits` runs over the composed configuration. So the toolkit's check and the build from a
 * document judge a sequence by the derivation the composer's rail judges it by, and a document the check passes is one
 * the rail passes. A `send`'s group and code are only told apart here, one command from another, and a pause's
 * length moves nothing: each is one instruction per device it holds, whatever it waits, the devices being `pauseGroups`
 * and every other a command of the list sends to, `sequencePauseGroups`, a called list's commands counting for the
 * steps that call it. So a group stands for a device here, and two devices given one group would be counted as one.
 *
 * **What it answers for**: the sequence's own list, the key copy, as a build from a document binds both a key and a
 * screen entry to, run from the top, which is how the remote runs it; the Harmony One's screen copy, which opens with
 * the beeper, is not asked about, since no build from a document composes one. Undefined where the family composes no
 * sequence, `sequenceSendLists` absent.
 */
export function sequenceQueuePeak(
  steps: readonly SequenceStep[],
  pauseGroups: readonly number[],
  shape: SendShape,
  options: SequenceQueueOptions = {},
): number | undefined {

  const { around, called = [] } = options;

  if (shape.sequenceSendLists === undefined) return undefined;

  // Each distinct command's lists first, numbered from 0 as they are laid, the commands of the lists called among them,
  // then each called list, then the sequence's own list last.
  const lists: Instruction[][] = [];
  const sendLists = new Map<string, number>();
  for (const step of [...steps, ...called.flat()]) {
    if (!('send' in step)) continue;

    const key = `${step.send.group}:${step.send.code}`;
    if (sendLists.has(key)) continue;

    sendLists.set(key, lists.length);
    const made = shape.sequenceSendLists(
      step.send.group,
      step.send.code,
      0,
      lists.length,
    );
    lists.push(...made.map((body) => body.map(([operand, opcode]) => ({ operand, opcode }))));
  }

  // A pause's length is no part of the count, so one the composer refuses is counted as the longest it takes.
  const counted = (of: readonly SequenceStep[]): SequenceStep[] => of.map((step): SequenceStep => ('pause' in step
    ? { pause: Math.min(Math.max(step.pause, 1), PAUSE_TENTHS_MAX) }
    : step));
  const sendListOf = (group: number, code: number): number => sendLists.get(`${group}:${code}`) as number;

  // Each list a step calls, laid as the composer lays a sequence's own; a call names it by its place in `called`, which
  // is turned into its number here. A call inside a called list is not followed, since none is composed.
  const calledAt = called.map((one) => {
    if (one.some((step) => 'call' in step)) throw new ComposeError('a list a step calls calls no list of its own here');
    lists.push(sequenceBody(counted(one), sendListOf, pauseGroups));
    return lists.length - 1;
  });
  // A pause of the steps holds the devices the lists they call send to as well, as the build from a document names
  // them for an activity's extra steps: each called list's commands, in the place of the step that calls it.
  const reached = steps.flatMap((step) => ('call' in step ? called[step.call] ?? [] : [step]));
  const held = sequencePauseGroups(pauseGroups, reached);
  const body = sequenceBody(
    counted(steps).map((step): SequenceStep => {
      if (!('call' in step)) return step;

      const at = calledAt[step.call];
      if (at === undefined) throw new ComposeError(`a step calls list ${step.call} of the ${called.length} given`);

      return { call: at };
    }),
    sendListOf,
    held,
  );
  const run = around === undefined
    ? body
    : around(body.map((one) => [one.operand, one.opcode] as const)).map(([operand, opcode]) => ({ operand, opcode }));
  lists.push(run);

  return runOver(lists, lists.length - 1)?.peak;

}

/** What `sequenceQueuePeak` is told besides the steps. */
export interface SequenceQueueOptions {
  /**
   * The list the steps' body runs inside, made from the body: what an activity's extra steps are, the body written into
   * a list of the family's with instructions before or after it, `ActivitySteps`. Absent runs the body as a list of its
   * own, a sequence's. Every instruction it adds that calls no list is counted and never followed, so an operand the
   * caller does not know may stand in.
   */
  readonly around?: (body: ListBody) => ListBody;
  /**
   * The steps of each list a `call` step names, by the step's number: what an activity's extra step running one of its
   * sequences calls, a copy of that sequence's list, laid as the composer lays a sequence's own with the send lists of
   * its commands, so the call is followed into it. Each holds commands and pauses alone. Absent is none.
   */
  readonly called?: readonly (readonly SequenceStep[])[];
}

/**
 * The devices an activity switches on, as infrared groups, in the order its start switches them.
 *
 * **This is the pause's device list on all four compiles that hold a sequence.** The Harmony One's TV
 * kijken switches on the television, the set top box and the receiver in that order, and every pause of
 * both sequences names exactly those three in exactly that order: groups 3, 2 and 0 on the spare's own
 * compile, and 6, 14 and 9, then 4, 14 and 6, then 2, 7 and 4 on the three protocol compiles, whose
 * added devices renumber them. So descending group order, which fits the first, fails the other three.
 * The order of the activity's roles in the account is the same order in all four and is not separated;
 * the account's own `PowerOnOrder`, receiver first, does **not** fit and is not used. A device the activity
 * uses that has no power variable, a media player for instance, is outside this list, and whether a
 * pause names it is unmeasured: in the sample all three devices have one.
 *
 * Read by walking the enter handler, tag 1, through every `0x7F` it calls, collecting writes of 1 into
 * a device's `Power` variable.
 */
export function activityPauseGroups(c: Container, set: number): number[] {
  const lists = c.actionLists();
  const address = handlerSets(c)?.addresses[set];
  if (lists === undefined || address === undefined) throw new ComposeError(`base slot 9 has no entry ${set}`);
  const enter = taggedList(c, address)?.entries.find((one) => one.tag === HANDLER_TAG_ENTER);
  if (enter?.opcode !== ACTION_LIST_INDEX_OPCODE) throw new ComposeError(`entry ${set} has no enter list`);

  // Power variable to group, through what its switch on transition sends: the list a
  // `Power` variable's move to 1 runs sends that device's code and no other device's. Not through the
  // device's label, which `devices` pairs with a group by several routes and which on the spare Harmony
  // One after the sequences were authored leaves the set top box's power variable unnamed.
  const power = new Map<number, number>();
  const sends = infraredGroupsPerList(c);
  const records = new Map(stateVariables(c).map((one) => [one.index, one.record]));
  for (const variable of deviceVariables(c)) {
    if (variable.property !== 'Power') continue;
    for (const value of records.get(variable.index)?.values ?? []) {
      if (value.to !== 1 || value.opcode !== ACTION_LIST_INDEX_OPCODE) continue;
      const groups = sends.get(value.operand);
      if (groups?.size === 1) power.set(variable.index, [...groups][0] as number);
    }
  }
  const out: number[] = [];
  const seen = new Set<number>();
  const walk = (index: number, depth: number): void => {
    if (seen.has(index) || depth > 6) return;
    seen.add(index);
    for (const one of lists[index] ?? []) {
      if (one.opcode === ACTION_LIST_INDEX_OPCODE) walk(one.operand, depth + 1);
      else if (one.opcode >= STATE_WRITE_BASE && one.operand === 1) {
        const group = power.get(one.opcode - STATE_WRITE_BASE);
        if (group !== undefined && !out.includes(group)) out.push(group);
      }
    }
  };
  walk(enter.operand, 0);
  return out;
}

/**
 * Compose a sequence onto a configuration: a send list for every command that lacks one, and one
 * sequence list per copy, appended to base slot 10.
 *
 * **Refused when the result does not fit the action queue**, by `assertQueueFits` over the whole
 * configuration, so a sequence is judged together with whatever calls it. The error is the queue's own
 * `QueueError`, which names the list and its peak.
 *
 * What it does not do is bind the copies: a key binding is `bindKeyToList`, and a screen item belongs
 * to the page composers. So the lists exist and nothing runs them until a binding names them.
 */
export function composeSequence(given: Container, sequence: ComposeSequence): ComposedSequence {

  const sends = sequenceSends(given, sequence);
  const { container: c, sendLists } = sends;
  const bodies = [...sends.bodies];
  let next = sends.next;

  const body = sequenceBody(sequence.steps, (group, code) => sendLists.get(`${group}:${code}`) as number,
                            sequence.pauseGroups);
  const copies = sequence.copies ?? ['key'];
  if (copies.length === 0) throw new ComposeError('a sequence needs at least one copy to be bound');
  const traits = traitsOf(given);
  const lists: number[] = [];
  for (const copy of copies) {
    // The beeper on the Harmony One's screen copy only: no screen item on the 600, 650 or 700 opens
    // with one, and Logitech's compile of the Harmony 650's test setup gives its Radio item the key
    // copy's body with none.
    const opened = copy === 'screen' && traits.screenItemsBeep ? [SCREEN_ITEM_BEEP, ...body] : body;
    if (opened.length > 0xff) throw new ComposeError(`a list states its count in a byte and this is ${opened.length}`);
    bodies.push(opened.map((one) => [one.operand, one.opcode] as const));
    lists.push(next);
    next += 1;
  }

  const appended = appendActionLists(c, bodies);
  const result = parse(restamped(appended.bytes));
  // The rail. Over the whole configuration rather than the new lists alone, so a composed sequence and
  // whatever already calls into the lists it reuses are judged together.
  assertQueueFits(result);
  let peak = 0;
  for (const list of lists) peak = Math.max(peak, queueRun(result, list)?.peak ?? 0);
  return {
    bytes: Uint8Array.from(result.blob), lists, sendLists, created: sends.created, sent: sends.sent,
    recordsCreated: sends.recordsCreated, peak,
  };
}

/**
 * **A sequence's sends composed, and its body given back rather than put in a list of its own**: every record and send
 * list `composeSequence` makes for `sequence`'s commands, by the same derivation, appended, and the body
 * `composeSequence` would put in each copy, `sequenceBody`, for a caller that writes the steps into a list of its own
 * making. What an activity's extra steps are composed by, `ActivitySteps`, so a step of an activity's start or end
 * sends a command and pauses exactly as a step of a sequence does.
 *
 * The send lists it appends go through the queue's rail as `composeSequence`'s do; the body is in no list yet, so the
 * caller judges the list it writes it into, once that is in the configuration.
 */
export function composeSequenceSends(
  given: Container,
  sequence: Omit<ComposeSequence, 'copies'>,
): ComposedSequenceSends {

  const sends = sequenceSends(given, sequence);
  const body = sequenceBody(
    sequence.steps,
    (group, code) => sends.sendLists.get(`${group}:${code}`) as number,
    sequence.pauseGroups,
  );
  const result = sends.bodies.length === 0
    ? sends.container
    : parse(restamped(appendActionLists(sends.container, sends.bodies).bytes));

  assertQueueFits(result);

  return {
    bytes: Uint8Array.from(result.blob),
    body,
    sendLists: sends.sendLists,
    created: sends.created,
    sent: sends.sent,
    recordsCreated: sends.recordsCreated,
  };

}

/** What `composeSequenceSends` gives back: the configuration with the sends in it, and the body that runs them. */
export interface ComposedSequenceSends {
  readonly bytes: Uint8Array;
  /** The steps as instructions, `sequenceBody`: each command a call of its send list, each pause one wait per device. */
  readonly body: readonly Instruction[];
  readonly sendLists: ReadonlyMap<string, number>;
  readonly created: readonly number[];
  readonly sent: ReadonlyMap<string, number>;
  readonly recordsCreated: readonly string[];
}

/** The sends of a sequence before anything is appended to base slot 10, `sequenceSends`. */
interface SequenceSends {
  /** The configuration with every one block copy the sends need appended to its group. */
  readonly container: Container;
  /** The send lists still to append, numbered from the table's end. */
  readonly bodies: readonly (readonly [number, number])[][];
  /** The first list after them. */
  readonly next: number;
  readonly sendLists: Map<string, number>;
  readonly created: number[];
  readonly sent: Map<string, number>;
  readonly recordsCreated: string[];
}

/**
 * The part of a sequence every caller composes alike, `composeSequence` and `composeSequenceSends`: the steps checked,
 * the record each command sends, and its send list, an existing one where the configuration has one and new bodies
 * otherwise, not appended yet so the caller appends them with its own lists in one go.
 */
function sequenceSends(given: Container, sequence: Omit<ComposeSequence, 'copies'>): SequenceSends {
  // Composed for the families in the registry: the Harmony One, where a compiled sequence exists to
  // score against, and the Harmony 600, 650 and 700, where the form is carried over. A send list of any
  // other remote has a shape this module has not been taught, so it is refused.
  const architecture = given.architecture;
  if (architecture === undefined || familyOf(given) === undefined) {
    throw new ComposeError(
      `a sequence is composed for a Harmony One or a Harmony 600, 650 or 700, not architecture ${architecture ?? 'none'}`);
  }
  if (sequence.steps.length === 0) throw new ComposeError('a sequence has at least one step');
  const groups = irGroups(given) ?? [];
  const checkGroup = (group: number, what: string): void => {
    if (!Number.isInteger(group) || group < 0 || group >= groups.length) {
      throw new ComposeError(`${what} names group ${group} and the configuration has ${groups.length}`);
    }
  };
  for (const group of sequence.pauseGroups) checkGroup(group, 'a pause');
  if (new Set(sequence.pauseGroups).size !== sequence.pauseGroups.length) {
    throw new ComposeError('a pause names each device once');
  }
  for (const step of sequence.steps) {
    if (!('send' in step)) continue;
    const { group, code } = step.send;
    checkGroup(group, 'a command');
    const records = (groups[group] as { addresses: number[] }).addresses.length;
    if (!Number.isInteger(code) || code < 0 || code >= records) {
      throw new ComposeError(`group ${group} holds ${records} codes, so code ${code} sends nothing`);
    }
    const quantity = Object.hasOwn(sequence.interKeyDelays, group) ? sequence.interKeyDelays[group] : undefined;
    if (quantity === undefined || !Number.isInteger(quantity) || quantity < 0 || quantity > 0xff) {
      throw new ComposeError(`group ${group} needs its inter key delay, 0 to 255 tenths, and has ${quantity}`);
    }
  }

  // The record each command sends, before any list is made, since a copy the group lacks is a record
  // appended to base slot 5 and the lists below are numbered in the container that results.
  // What a send is, and which record a command sends where the caller does not say, is the family's,
  // `Family.sends`.
  const shape = sendsOf(given);
  const mode = sequence.records ?? shape.sequenceRecords;
  if (mode === 'copy' && shape.oneBlockCopyRefusal !== undefined) throw new ComposeError(shape.oneBlockCopyRefusal);
  let c = given;
  const sent = new Map<string, number>();
  const recordsCreated: string[] = [];
  for (const step of sequence.steps) {
    if (!('send' in step)) continue;
    const { group, code } = step.send;
    const key = `${group}:${code}`;
    if (sent.has(key)) continue;
    if (mode === 'named') {
      sent.set(key, code);
      continue;
    }
    const found = oneBlockCopy(c, (irGroups(c) ?? [])[group]?.addresses ?? [], code);
    if ('code' in found) {
      sent.set(key, found.code);
      continue;
    }
    const appended = appendCopyRecord(c, group, found.copy);
    c = parse(appended.bytes);
    sent.set(key, appended.code);
    recordsCreated.push(`${group}:${appended.code}`);
  }

  // Resolve every distinct command to a send list: the configuration's own where one sends that code at
  // the device's inter key delay, and a new one otherwise. The Harmony One compile made its own for the
  // eighteen commands no list sent at that amount and shared one per command between every step and copy.
  const existing = shape.sendLists(c);
  const table = c.pointerArrayAt(archSlot(architecture, ACTION_LIST_TABLE_SLOT));
  if (table === undefined) throw new ComposeError('base slot 10 does not read as a table');
  let next = table.values.length;
  const sendLists = new Map<string, number>();
  const created: number[] = [];
  const bodies: (readonly [number, number])[][] = [];
  for (const step of sequence.steps) {
    if (!('send' in step)) continue;
    const { group } = step.send;
    const key = `${group}:${step.send.code}`;
    if (sendLists.has(key)) continue;
    // The record this command sends, which under `'copy'` is not the one the caller named.
    const code = sent.get(key) as number;
    const quantity = sequence.interKeyDelays[group] as number;
    const found = existing.find((one) => one.group === group && one.code === code && one.quantity === quantity);
    if (found !== undefined) {
      sendLists.set(key, found.list);
      continue;
    }
    created.push(next);
    sendLists.set(key, next);
    // The family's send, its own list first: the send and its quantity alone, or on the Harmony 600, 650 and
    // 700 the send behind a delay step of a private load and condition calling the device's one delay list,
    // with the operands its other commands' pairs carry.
    const made = shape.newSendLists(existing, group, code, quantity, next);
    bodies.push(...made.map((one) => [...one]));
    next += made.length;
  }

  return { container: c, bodies, next, sendLists, created, sent, recordsCreated };
}

/**
 * Point one key of a base slot 9 entry at a list, as a same length edit: what a key bound to a
 * sequence is, on the Harmony One's sample, a press entry calling the sequence's key copy.
 *
 * **Only a key the entry already binds, by a press and nothing else.** Adding an entry is a length
 * change this edit does not make, and a key that also has a release or repeat entry would keep doing
 * its old command when held, which is a key that does two things.
 */
export function bindKeyToList(c: Container, set: number, scan: number, list: number): Edit[] {
  const address = handlerSets(c)?.addresses[set];
  if (address === undefined) throw new EditError(`base slot 9 has no entry ${set}`);
  const tagged = taggedList(c, address);
  if (tagged === undefined) throw new EditError(`base slot 9 entry ${set} does not read as a tagged list`);
  if (!Number.isInteger(list) || list < 0 || list > 0xffff || list >= (c.actionLists()?.length ?? 0)) {
    throw new EditError(`there is no base slot 10 list ${list}`);
  }
  const forScan = tagged.entries.map((one, index) => ({ one, index }))
    .filter(({ one }) => (one.tag & SCAN_CODE_MASK) === scan);
  const press = (KEY_EVENT_PRESS << KEY_EVENT_SHIFT) | scan;
  if (forScan.length === 0) throw new EditError(`entry ${set} does not bind scan ${scan}, and adding it changes a length`);
  if (forScan.length !== 1 || (forScan[0] as { one: { tag: number } }).one.tag !== press) {
    throw new EditError(`entry ${set} binds scan ${scan} ${forScan.length} times, not by one press alone`);
  }
  const { index } = forScan[0] as { index: number };
  const stride = tagged.wide ? 5 : 4;
  const at = tagged.start + (tagged.wide ? 2 : 1) + stride * index + stride - 3;
  return [{
    start: at,
    bytes: Uint8Array.from([list & 0xff, list >>> 8, ACTION_LIST_INDEX_OPCODE]),
    owner: `entry ${set} scan ${scan}`,
  }];
}
