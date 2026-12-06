/**
 * The infrared half of composing a device, shared by every family that stores its codes as base slot 5
 * records, plan 007. Until that plan it opened `compose.ts`, and it reads as it did:
 *
 * Compose a device into a config: the insertions of `docs/adding-a-device.md` phase 6, built on the
 * relocation pass and on the stated code emitters, and nothing else new.
 *
 * **This file is the infrared half**, base slot 5: a new device group, one record per command, and
 * the duration blocks those records point at, all derived from codes as Logitech's catalogue states
 * them. The device's name, its state variables, its action lists and its screen page are the other
 * half and land here as they are built, in the checklist's own order.
 *
 * The layout mirrors the generator's: the blocks, records and the group's own record array go into
 * one hole immediately below base slot 5's section, which is where every config here keeps them,
 * and the section itself, the count prefixed array of group pointers, grows by one entry at its
 * end. Appending is load bearing: a device is its group's **index**, so inserting anywhere but the
 * end would renumber every existing device under the action lists that drive them.
 *
 * **What a block stores is not what the emitter speaks.** `blockOfStatedCode` returns merged
 * intervals, one pulse per physical interval, because two adjacent words of one kind are one
 * interval and no receiver can see the join, section 164. A duration word holds fifteen bits, so a
 * long silence is spelled as several words, and phase 7 measured the generator's spelling rather
 * than assuming one: `compiledBlockWords` below, section 174. Reading merges back to the same
 * train whatever the split, which is what lets the spelling be a convention and not a meaning.
 *
 * Read only towards hardware, like `relocate.ts`: the result is bytes in memory.
 */
// **The opcodes come from the one place each is named**, and until 6 September 2026 this file had
// its own `SEND_INFRARED` and its own `RUN_ACTION_LIST` beside the copies in `inventory.ts` and
// `sections.ts`. All correct, none able to see the others: the state `isa.py`'s docstring forbids.
// Plan 007 removed the screen opcodes `compose.ts` still spelled and the seven private copies of
// `0x7E` across the codec, which `inventory.ts` names as `ENTER_MODE` now.
import { joinedGaps } from '../catalogue/archive.ts';
import { hexOf, u24 } from '../support/bytes.ts';
import { Writer } from '../container/emit.ts';
import { archSlot, Container, IR_TABLE_SLOT, parse } from '../container/gspm.ts';
import {
  IR_BLOCK_LIMIT, IR_CLASS_STREAM, IR_POINTERS_PER_GROUP, IR_PULSE_MAX, irBuildBlock, irBuildRecord, irGroups,
  type IrPulse,
} from '../infrared/ir.ts';
import { type Pulse } from '../infrared/irframe.ts';
import type { SendingRanges } from '../recipe/recipe.ts';
import { relocate } from '../edit/relocate.ts';
import { ComposeError, restamped } from './core.ts';
import {
  blockOfStatedCode, longPressBlockOfStatedCode, statedCode, type StatedCode, statedProtocol,
} from '../infrared/stated.ts';

/** One command to put on the new device, as the catalogue spells it. */
export interface ComposeCommand {
  /** The code, whole: `G:Toshiba 32 Bit:(0x20DF10EF)(Repeat)():3`. */
  readonly stated: string;
  /**
   * `stated` as its family's definition reads it, `statedCodeOfDefinition` in `archive.ts`, where the
   * caller has the archive; absent, `stated` is read at the widths its family's name spells.
   *
   * **The name is not enough to read a code**: the number before `Bit` is the digit count on
   * some families whose cell carries more than one bit and neither count on as many, and several names state
   * no width at all, so a code
   * the name cannot read is one the table's block and the held power step cannot be built for either. The
   * catalogue composer passes this for every command, so the record is built from one reading of the
   * string, the one `make prontocheck` holds against the archive's renderings.
   *
   * @privateRemarks
   * Section 359.
   * section 231.
   */
  readonly read?: StatedCode;
  /**
   * Whether the command repeats while its key is held, which nothing states:
   * a record's held block is per command in the format and the catalogue does not say. Absent means
   * take the family's repeat block where the family has one, which is right for volume and channel
   * keys and harmless for the rest, and `false` refuses it for a command that must not repeat.
   *
   * @privateRemarks
   * Phase 4's audit gap 2.
   */
  readonly held?: boolean;
  /**
   * The silence in front of the once block: every once block in every
   * Logitech compile leads with one, 2032 of 2032 across both generator eras, 50 ms on most
   * commands and 500 ms or a second on the ones that deserve a settling time, power and inputs
   * mostly. Absent means the 50 ms the majority carries; the catalogue does not state the longer
   * ones, so a caller that knows better says so here.
   *
   * @privateRemarks
   * Phase 7's first measurement.
   */
  readonly leadInUs?: number;
  /**
   * A power step the catalogue holds for this many milliseconds, or a command a person holds for that long,
   * `RecipeSending.holdMs`: the record is `longPressBlockOfStatedCode`'s, its frames counted for the hold, with no
   * held block, the way Logitech's compiler writes one. `held` does not apply and is refused. **The lead in defaults to none
   * here**, as every long press version of the Harmony 650 and 700 compiles has none; a
   * `leadInUs` given goes in front of the frames, which is how the Harmony 880 and 885 compiles open one,
   * with the device's delay between devices, `reference/infrared/sending.md`, "The delay between devices on the
   * Harmony 880 and 885".
   *
   * @privateRemarks
   * sections 306 to 309; section 309. A person's hold is requirement R89.
   */
  readonly holdMs?: number;
  /**
   * **Whether `holdMs` is a person's**, `RecipeSending.holdMs`: its frames are then counted at the length the code is
   * played, so the block lasts the hold at least and less than one frame more, where a catalogue power step's hold is
   * counted as Logitech's compiler counts it, at the lengths the definition states, `longPressBlockOfStatedCode`.
   * Absent, the catalogue's count, so a command nobody tuned is built as before.
   *
   * @privateRemarks
   * Requirement R89.
   */
  readonly holdAsPlayed?: true;
  /**
   * **How long a held key waits before its first repeat**, in microseconds, counted from the first frame of the press:
   * the first block's length after its lead in, `RecipeSending.heldDelayMs`. The firmware plays the first block whole
   * and only then looks at the keypad, stepping to the held block while a key is down, so the first repeat starts
   * exactly where the first block ends, `reference/config-format/infrared-records.md`, "Once, held and tail". The
   * frames stay as the code states them and the silence after the last one is set to make up the length, which is the
   * one part of the block Logitech's compiler takes from the protocol's frame length rather than from the code.
   * Absent, that length is the protocol's, the press's copies each followed by its own gap.
   *
   * A record with no held block does not repeat, so a wait is refused there rather than written into a block nothing
   * waits on: a command held for a time, `holdMs`, and a code whose family has no held block.
   *
   * @privateRemarks
   * Requirement R89.
   */
  readonly heldDelayUs?: number;
  /**
   * **How long one repeat of a held key takes**, in microseconds: the held block's own length, frames and the silence
   * after them, `RecipeSending.heldPaceMs`, since the firmware replays the held block whole for as long as the key is
   * down, `reference/config-format/infrared-records.md`, "Once, held and tail". Set as the wait is, by the silence after
   * the block's last frame. Absent, the protocol's frame length. Refused on a record with no held block, as the wait is.
   *
   * @privateRemarks
   * Requirement R89.
   */
  readonly heldPaceUs?: number;
  /**
   * The press's blocks where the caller derived them at the device's count: `once`
   * is the record's first block without its lead in and `held` the second.
   *
   * **The table cannot hold these because the count is the device's and not the family's.** A whole block
   * is the family's shape plus how many repetitions a press sends, and for the families whose definition
   * states no count the compiler takes it from the device, so one family has as many blocks as its
   * devices have counts. `catalogueCommandBlocks` in `cataloguecodes.ts` derives them from the
   * family's definition at the device's count, where the table holds no block for the family and where
   * its block was measured on a device stating another count; a caller without the archive leaves this
   * out and gets the table's block, or a refusal where it has none. **Given, they win over the table's
   * block**: a table block carries the count of the one device it
   * was measured on, so where the caller has derived another one the table's is the wrong one.
   *
   * @privateRemarks
   * The table's block won over them until section 350.
   * sections 348 and 350.
   */
  readonly blocks?: StatedBlocks;
  /**
   * The same command with its toggle bit flipped, which becomes the record's **second pointer group**,
   * `reference/config-format/infrared-records.md`: `read` and `blocks` as above, for the flipped code, composed
   * the same way as the command itself, so the second group is the first group's derivation applied to other
   * frames.
   *
   * @privateRemarks
   * **Why a record carries the code twice.** A toggle family's code holds one bit that must change on every
   * press so an appliance can tell a second press from a held key, and the remote has no arithmetic to
   * change it. So Logitech's compiler writes two groups, the code as stated and the code flipped, on every
   * record of every toggle family in every compile of theirs measured, and the firmware alternates between them per
   * device. `withToggleFlipped` in `archive.ts` carries the measurement. Absent for a code with no toggle bit.
   */
  readonly toggled?: ToggledCode;
  /**
   * **A code held as pulses**, the document's `RecipeLearnedCode`: where given, the record is this code as it is
   * stated, its carrier and each group's runs written as its blocks word for word, `learnedBlock`, and `stated` only
   * names it in a refusal. Nothing the catalogue says of a code is asked, and nothing of the composer's own per command
   * parameters is put on it: a hold, a lead in, a held wait and a pace are refused, since the runs are the record.
   *
   * @privateRemarks
   * R19; decision 51.
   */
  readonly learned?: ComposeLearned;
}

/**
 * A code held as pulses as the composer takes it: the carrier as its period in nanoseconds, and one group of runs per
 * pointer group of its record, the code as stated first and, for a toggling code, the code with its toggle bit
 * flipped, `ComposeCommand.learned`.
 */
export interface ComposeLearned {
  readonly periodNs: number;
  readonly groups: readonly StatedBlocks[];
}

/**
 * **One run of a code held as pulses as the block a record stores**: each pulse a word, a pulse longer than a word
 * holds spelt over several, `blockWordsOf`, and the closing zero word. A run read off a record word by word comes back
 * as the same bytes, every class 1 record of the configurations measured,
 * `reference/config-format/infrared-records.md`, "For a writer". The one writing of a kept run, which a build and a
 * takeover's check of what it keeps both go through.
 */
export function learnedBlock(run: readonly Pulse[]): Uint8Array {
  return irBuildBlock(blockWordsOf(run));
}

/** A press's blocks as pulses, derived outside the rhythm table, `ComposeCommand.blocks`. */
export interface StatedBlocks {
  readonly once: readonly Pulse[];
  /** Absent for a command that repeats nothing while held. */
  readonly held?: readonly Pulse[];
  /**
   * What the key sends when it comes up, the code's third group: the record's **third** pointer, which the
   * firmware plays at the end whether the key was held or not. Logitech's compiler puts a
   * code's release group there: the PlayStation 3's `StopSpacer`, a
   * six second silence, on the Harmony One, 650 and 700, and `Microsoft 36 Bit`'s constant release on the
   * contributed Harmony 880 or 885 configurations, the two distinct tails measured. Absent for a code
   * naming no release group.
   *
   * @privateRemarks
   * section 127; section 365.
   */
  readonly release?: readonly Pulse[];
}

/** A command's code with its toggle bit flipped, `ComposeCommand.toggled`. */
export interface ToggledCode {
  readonly read: StatedCode;
  readonly blocks?: StatedBlocks;
}

/**
 * One step of a power action as the catalogue states it: a command, and how long it is held where the
 * catalogue says, `DriveStep` in `driving.ts`. A step held for a time gets a record of its own holding
 * the frames that time sends; a step that is not still gets a record of its own, the
 * ordinary press without its lead in silence, which is what every power step record Logitech compiled
 * for the Harmony 650 holds, measured on three devices word for word.
 *
 * @privateRemarks
 * section 309.
 */
export interface ComposePowerStep {
  readonly stated: string;
  /** `stated` as its family's definition reads it, `ComposeCommand.read`. */
  readonly read?: StatedCode;
  readonly holdMs?: number;
  /** Whether `holdMs` is a person's, counted at the length the code is played, `ComposeCommand.holdAsPlayed`. */
  readonly holdAsPlayed?: true;
  /** The press's blocks where the rhythm table has none for its family, `ComposeCommand.blocks`. */
  readonly blocks?: StatedBlocks;
  /** The code with its toggle bit flipped, the record's second group, `ComposeCommand.toggled`. */
  readonly toggled?: ToggledCode;
  /** The code held as pulses the step sends, `ComposeCommand.learned`: its record is that code as stated. */
  readonly learned?: ComposeLearned;
  /**
   * The silence in front of this step's record where a person stated one for the command it sends,
   * `RecipeSending.leadInMs`: it stands over the family's, `SendShape.powerStep`, for this step alone, as a
   * person's lead in stands over the 50 ms an ordinary command gets, `ComposeCommand.leadInUs`. Absent, the family's.
   *
   * @privateRemarks
   * Requirement R89.
   */
  readonly leadInUs?: number;
}

/** The lead-in the generator gives a command nothing says more about, measured in phase 7. */
export const COMPILED_LEAD_IN_US = 50000;

/**
 * A whole block's words the way Logitech's generator spells them, phase 7 and section 174: the
 * lead-in silence first where one is given, every long silence split under the half word rule, and
 * the trailing gap ending in a **one microsecond** space carved out of it. All of it physically
 * nil, since two adjacent spaces are one interval, section 164; adopted so a composed block is the
 * block their generator would have written, and checked by respelling every block of their own
 * compiles, both generator eras.
 *
 * The half word rule, which three word level diffs kept refusing until it was found: a silence is
 * spelt as maximal words and a remainder, and **no word may fall below half the maximum**, so a
 * remainder under 16384 gives back one maximal and the last two words share their sum, smaller
 * half first. 50000 is `32767, 17233`; 40222 is `20111, 20111`; 500000 is fourteen maximals then
 * `20631, 20631`.
 *
 * **The microsecond comes off the trailing gap before the gap is split, not after**, section 309.
 * This carved it off the last word of the split until 2 October 2026, which gives the same words
 * except where the split ends in a balanced pair whose total is odd: the Panasonic family's 74801 is
 * `32767, 21016, 21017, 1` in every compile and was `32767, 21017, 21016, 1` here. Over every block
 * of the corpus and the compiles, carving first is the only spelling that fits on thousands and
 * carving last is the only one on none.
 */
export function compiledBlockWords(
  pulses: readonly Pulse[], leadInUs = 0,
  // **A release block is spelt without the carved microsecond**, section 365: every record
  // tail of every configuration in the lab ends on its gap or a mark, never on the one microsecond word.
  options: { readonly carve?: boolean } = {},
): IrPulse[] {
  // **A silence handed over in chunks is spelt whole**, section 359: Logitech's definition route states a
  // gap longer than a word as chunks of one word each, `joinedGaps` in `archiveblock.ts`, and the rule below
  // can only be applied to a silence it sees whole. Spelt chunk by chunk, `Microsoft 30 Bit`'s 68643 was
  // 32767, 32767 and 3109 where Logitech writes 32767, 17938 and 17938.
  const joined = joinedGaps(pulses);
  const led = leadInUs > 0 ? [{ mark: false, us: leadInUs }, ...joined] : joined;
  const words: IrPulse[] = [];
  // The trailing gap gives up its last microsecond first, then the rest is spelled like any silence.
  const lastAt = led.length - 1;
  const carved = options.carve !== false && lastAt >= 0 && !led[lastAt]!.mark && led[lastAt]!.us >= 2;
  for (const [at, pulse] of led.entries()) {
    if (pulse.mark) {
      // A mark over the ceiling is spelt maximal first like blockWordsOf spells it; none of the
      // corpus's marks reach the ceiling, so the arm exists for completeness rather than evidence.
      words.push(...blockWordsOf([pulse]));
      continue;
    }
    let left = carved && at === lastAt ? pulse.us - 1 : pulse.us;
    while (left > IR_PULSE_MAX) {
      const remainder = left - IR_PULSE_MAX;
      if (remainder < (IR_PULSE_MAX + 1) / 2) {
        const low = Math.floor(left / 2);
        words.push({ mark: false, microseconds: low }, { mark: false, microseconds: left - low });
        left = 0;
        break;
      }
      words.push({ mark: false, microseconds: IR_PULSE_MAX });
      left = remainder;
    }
    if (left > 0) words.push({ mark: false, microseconds: left });
  }
  if (carved) words.push({ mark: false, microseconds: 1 });
  return words;
}

/** A time in microseconds as milliseconds, for a refusal written in the unit a document states it in. */
const inMilliseconds = (us: number): number => us / 1000;

/**
 * **A block's pulses with the silence after its last mark set, so the block lasts `lengthUs`**, counted from its first
 * mark where `fromFirstMark` is set and from its start otherwise. Everything up to the last mark is kept as it was
 * given, so the frames and the gaps between them stay the code's and only the trailing silence changes, which is spelt
 * whole by `compiledBlockWords` and gives up its closing microsecond as every trailing gap does.
 *
 * The length has to be longer than what it is counted over, so that a silence is left: a block cannot be shorter than
 * its own frames, and a held key's repeat or its first repeat cannot start before the frame in front of it has ended.
 * `refusal` says why, given the frames' own length in microseconds.
 *
 * Generic: the three pointers of a group are played the same way on every family that builds a held wait or pace,
 * `reference/config-format/infrared-records.md`, "Once, held and tail".
 */
function withLength(
  pulses: readonly Pulse[],
  lengthUs: number,
  options: { readonly fromFirstMark: boolean; readonly refusal: (framesUs: number) => string },
): Pulse[] {

  const firstMark = pulses.findIndex((one) => one.mark);
  const lastMark = pulses.findLastIndex((one) => one.mark);
  if (firstMark < 0) throw new ComposeError('a block that sends no frame has no length a held key could be timed by');
  const kept = pulses.slice(0, lastMark + 1);
  const framesUs = kept
    .slice(options.fromFirstMark ? firstMark : 0)
    .reduce((sum, one) => sum + one.us, 0);
  if (lengthUs <= framesUs) throw new ComposeError(options.refusal(framesUs));

  return [...kept, { mark: false, us: lengthUs - framesUs }];

}

/**
 * **How far each value of a person's tuning of one command may go in a record this composer builds**,
 * `RecipeSending`, in the unit a document states it in. The ceilings are this library's own and follow from one
 * number, `IR_BLOCK_LIMIT`: a block is read back to that many bytes, each duration is two of them and the last two
 * close the block, so a block holds at most 4095 durations.
 *
 * * **A time**, the hold, the lead in, a held key's wait and its pace: each is silence or frames inside one block,
 *   and a duration is at most `IR_PULSE_MAX` microseconds, so no block lasts longer than 4095 of those, 134180 ms.
 * * **A count**: every copy of the code is a mark and a gap at least, two durations, so no block holds more than
 *   2047.
 *
 * **These are the outer bounds, true for every code.** What a given code takes is narrower, since its own frames use
 * part of the block, and that is judged on the code where a record is built, `readableBlock`, and listed by the check
 * of a document. The floors are the reader's: a count from 1, a time from 0.
 *
 * Generic: the bound is the library's reading of a block and the same on every family whose records this composer
 * builds, the Harmony One's, the Harmony 600, 650 and 700's and the Harmony 300 and 350's, each of which states it as
 * its own, `Family.sendingRanges`. What a remote's record player makes of a block near the bound is not read.
 *
 * @privateRemarks
 * R89.
 */
const MOST_DURATIONS_IN_A_BLOCK = IR_BLOCK_LIMIT / 2 - 1;
const LONGEST_BLOCK_MS = Math.floor((MOST_DURATIONS_IN_A_BLOCK * IR_PULSE_MAX) / 1000);
const MOST_COPIES_IN_A_BLOCK = Math.floor(MOST_DURATIONS_IN_A_BLOCK / 2);

export const RECORD_SENDING_RANGES: SendingRanges = {
  copies: {
    least: 1,
    most: MOST_COPIES_IN_A_BLOCK,
  },
  holdMs: {
    least: 0,
    most: LONGEST_BLOCK_MS,
  },
  heldDelayMs: {
    least: 0,
    most: LONGEST_BLOCK_MS,
  },
  heldPaceMs: {
    least: 0,
    most: LONGEST_BLOCK_MS,
  },
  leadInMs: {
    least: 0,
    most: LONGEST_BLOCK_MS,
  },
};

/**
 * A built block, refused where this library could not read it back: `irBlockLength` walks at most `IR_BLOCK_LIMIT`
 * bytes looking for a block's end, so a longer block, which a long silence spelt in words of at most 32767
 * microseconds can make, would be written and then read as one that never ends. The format itself states no length
 * for a block, and what the remote's player makes of a very long one is not read.
 */
function readableBlock(block: Uint8Array, what: string): Uint8Array {
  // Worded for a person: this sentence reaches an application through the check of a document, where "a block" means
  // nothing. What is too long is said, by how much, and what makes it fit.
  if (block.length > IR_BLOCK_LIMIT) {
    throw new ComposeError(`${what} would take ${block.length} bytes to store, and ${IR_BLOCK_LIMIT} is the most this `
      + 'library stores for it and reads back: a shorter time or a lower count fits');
  }

  return block;

}

export interface ComposedGroup {
  bytes: Uint8Array;
  /** The new device's group index, which is what an action list's send operand names. */
  group: number;
  /** How many records the group carries, one per command. */
  records: number;
}

/**
 * A merged train as the words a block stores: split anything over the fifteen bit ceiling.
 *
 * Maximal words first and the remainder last, and a zero remainder moved off by one microsecond so
 * no word terminates the block early. **This is a legal spelling, not the generator's**: phase 7
 * measured theirs and it is `compiledBlockWords`, whose gaps obey the half word rule and whose
 * trailing gap ends in a one microsecond word, section 174. This stays as the plain splitter the
 * spelled form builds on, and reading merges either back to the same train.
 */
export function blockWordsOf(pulses: readonly Pulse[]): IrPulse[] {
  const out: IrPulse[] = [];
  for (const pulse of pulses) {
    let left = pulse.us;
    while (left > IR_PULSE_MAX) {
      // Keep the next word nonzero: a remainder of exactly zero after a maximal word would write a
      // terminator in the middle of the block, so the last two words share the remainder instead.
      const take = left - IR_PULSE_MAX === 0 ? IR_PULSE_MAX - 1 : IR_PULSE_MAX;
      out.push({ mark: pulse.mark, microseconds: take });
      left -= take;
    }
    out.push({ mark: pulse.mark, microseconds: left });
  }
  return out;
}

// **`FIRMWARE_STATE_VARIABLE_MAX` is imported rather than restated**, and this file declared its own
// `FIRMWARE_STATE_VARIABLE_MAX = 12` beside it until 6 September 2026. The two were equal and the pairing was
// worse than an ordinary duplicate: the rails below read this file's copy while `compose.test.ts`
// imported the other one, so the check and the test that says the check is right were reading
// different constants. Section 138 is the reading, that the firmware owns variables 0 to 12 on every
// architecture, and section 284 the correction, that it owns 0 to 17 on arch 8, 12 and 14, so the
// rails below ask `firmwareStateVariableMax` for the container's own architecture.

/**
 * Append entries to one of the counted pointer tables, which is the one growth every section
 * shares: three bytes per entry at the table's end, then the count, then nothing else.
 */
export function appendTableEntries(
  c: Container, slot: number, targets: readonly number[],
): Uint8Array {
  // The caller names a table, so an empty one is one, section 376.
  const table = c.pointerArrayAt(slot, true);
  if (table === undefined) throw new ComposeError(`slot ${slot} does not read as a pointer table`);
  const at = table.start + table.length;
  const grown = relocate(c, at, 3 * targets.length);
  targets.forEach((target, k) => {
    grown.bytes.set(new Writer(3).u24(target).bytes, at + 3 * k);
  });
  const count = table.values.length + targets.length;
  const width = new Writer(table.width);
  if (table.width === 1) width.u8(count);
  else width.u16(count);
  grown.bytes.set(width.bytes, table.start);
  return grown.bytes;
}

/**
 * A group's blocks and records, built and laid out but not yet placed: `size` bytes, blocks first and the
 * records after them, which `write` puts at a blob offset and answers with each record's pointer, the address
 * a group's own array names it by. Split out of `composeIrGroup` so that a group appended to the table and a
 * group put into an empty entry of it, `fillIrGroup`, are built by one derivation, since two copies of how a
 * record is built are two copies until one of them moves.
 */
interface IrGroupContent {
  readonly size: number;
  readonly records: number;
  write(bytes: Uint8Array, at: number, base: number): number[];
}

function irGroupContent(commands: readonly ComposeCommand[]): IrGroupContent {
  if (commands.length === 0) throw new ComposeError('a device with no commands is not a device');

  // Every command's blocks, derived and refused early: composing half a device helps nobody. A record is
  // one pointer group per reading of the code: the code as stated and, where it toggles, the code with its
  // toggle bit flipped, both built by the steps below so they cannot drift apart.
  type BuiltGroup = { once: Uint8Array; held?: Uint8Array; release?: Uint8Array };
  const groupOf = (command: ComposeCommand, read: StatedCode, given: StatedBlocks | undefined): BuiltGroup => {

    // A wait or a pace for a held key is a property of a record that repeats, so where the record will have no held
    // block it is refused rather than written into a block nothing waits on.
    const heldTimed = command.heldDelayUs !== undefined || command.heldPaceUs !== undefined;
    // In a person's words, since the check of a document says this sentence: the record has nothing it repeats while
    // a key is held, which is all "no held block" means to somebody choosing a wait and a pace.
    const noRepeat = `${command.stated} is not sent again while its key is held, so how long a held key waits `
      + 'and how fast it repeats cannot be built';

    if (command.holdMs !== undefined) {
      if (heldTimed) throw new ComposeError(`${noRepeat}: a command held for a time is sent once, for that long, and does not repeat`);
      // No held block: the record is played once, its frames counted for the hold. A lead in is the caller's,
      // none by default, section 309, the device's delay between devices on the Harmony 880 and 885. The default
      // path's bytes are held word for word against Logitech's Harmony 650 and 700 compiles, held steps included,
      // by "a device composed from the catalogue switches with the records and the wiring Logitech compiles for
      // it" in `test/compose/devicepower.test.ts`, which passes unchanged since the lead in became the caller's.
      if (command.held === true) throw new ComposeError('a held power step has no held block');
      // A held step is cut from the press, section 309, and no compile here holds a held step of a code
      // naming a release group, so where its release would go is not seen.
      if (given?.release !== undefined) {
        throw new ComposeError(`${command.stated} names a release group, and no compile shows a held power step of one`);
      }
      const block = longPressBlockOfStatedCode(
        read,
        command.holdMs,
        undefined,
        given?.once,
        command.holdAsPlayed === true ? 'played' : 'stated',
      );
      if (block === undefined) {
        throw new ComposeError(`${command.stated} cannot be held for ${command.holdMs} ms: `
          + 'the hold is shorter than one press of it, or nothing states how long the parts of its code last');
      }
      return { once: irBuildBlock(compiledBlockWords(block, command.leadInUs ?? 0)) };
    }
    // The caller's blocks, derived at the device's count, where it gives them, sections 348 and 350;
    // the table's block otherwise, whose count is the one device's it was measured on.
    const once = given === undefined ? blockOfStatedCode(read, undefined, 'once') : [...given.once];
    if (once === undefined || once.length === 0) {
      throw new ComposeError(`${read.family} has no measured whole block, so nothing can be sent`);
    }
    const givenHeld = given?.held === undefined || given.held.length === 0 ? undefined : [...given.held];
    const held = command.held === false ? undefined
      : given !== undefined ? givenHeld : blockOfStatedCode(read, undefined, 'held');
    if (command.held === true && held === undefined) {
      throw new ComposeError(`${read.family} has no measured held block and one was demanded`);
    }
    // The release goes behind the third pointer, section 365, spelt as any trailing block is.
    const release = given?.release === undefined || given.release.length === 0 ? undefined : [...given.release];
    if (heldTimed && held === undefined) throw new ComposeError(noRepeat);

    // A person's wait and pace, R89: the first block made to last the wait from its first frame and the held block the
    // pace, each by the silence after its last frame, which is where the protocol's own frame length entered the block.
    // Untimed, the blocks are the code's as they were.
    const { heldDelayUs, heldPaceUs } = command;
    const timedOnce = heldDelayUs === undefined ? once : withLength(once, heldDelayUs, {
      fromFirstMark: true,
      refusal: (frames) => `${command.stated} cannot wait ${inMilliseconds(heldDelayUs)} ms before a held key repeats: `
        + `what one press of it sends takes ${inMilliseconds(frames)} ms from its first frame, so the wait has to be longer`,
    });
    const timedHeld = held === undefined || heldPaceUs === undefined ? held : withLength(held, heldPaceUs, {
      fromFirstMark: false,
      refusal: (frames) => `${command.stated} cannot repeat every ${inMilliseconds(heldPaceUs)} ms while its key is held: `
        + `one repeat of it takes ${inMilliseconds(frames)} ms to send, so the pace has to be longer`,
    });

    const onceBlock = irBuildBlock(compiledBlockWords(timedOnce, command.leadInUs ?? COMPILED_LEAD_IN_US));
    return {
      once: readableBlock(onceBlock, `what one press of ${command.stated} sends`),
      ...(timedHeld === undefined ? {} : {
        held: readableBlock(irBuildBlock(compiledBlockWords(timedHeld)), `what ${command.stated} repeats while its key is held`),
      }),
      ...(release === undefined ? {} : { release: irBuildBlock(compiledBlockWords(release, 0, { carve: false })) }),
    };

  };
  const built: { periodNs: number; groups: BuiltGroup[] }[] = [];
  for (const command of commands) {
    if (command.learned !== undefined) {
      built.push(learnedGroups(command, command.learned));
      continue;
    }
    // The caller's reading where it gives one, which is the definition's, section 359.
    const read = command.read ?? statedCode(command.stated);
    if (read === undefined) throw new ComposeError(`not a catalogue code: ${command.stated}`);
    const entry = statedProtocol(read.family);
    if (entry === undefined) {
      throw new ComposeError(`no measured rhythm for ${read.family}, so nothing can be sent`);
    }
    const toggled = command.toggled;
    built.push({
      periodNs: entry.periodNs,
      groups: [
        groupOf(command, read, command.blocks),
        ...(toggled === undefined ? [] : [groupOf(command, toggled.read, toggled.blocks)]),
      ],
    });
  }

  // Lay the hole out: blocks first, deduplicated by content the way the corpus shares them,
  // section 61, then the records, then the group's own record array.
  const blockAt = new Map<string, number>();
  const blocks: Uint8Array[] = [];
  let cursor = 0;
  const place = (block: Uint8Array): number => {
    const key = hexOf(block);
    const found = blockAt.get(key);
    if (found !== undefined) return found;
    blockAt.set(key, cursor);
    blocks.push(block);
    cursor += block.length;
    return cursor - block.length;
  };
  const laid = built.map((one) => ({
    periodNs: one.periodNs,
    groups: one.groups.map((group) => ({
      once: place(group.once),
      held: group.held === undefined ? undefined : place(group.held),
      release: group.release === undefined ? undefined : place(group.release),
    })),
  }));
  const blocksSize = cursor;
  // A header is twelve bytes and nine per pointer group, so a toggling code's record is nine longer.
  const recordSizes = laid.map((one) => 12 + 3 * IR_POINTERS_PER_GROUP * one.groups.length);
  const recordAt = recordSizes.map((_, k) => blocksSize + recordSizes.slice(0, k).reduce((a, b) => a + b, 0));
  const size = blocksSize + recordSizes.reduce((a, b) => a + b, 0);

  return {
    size,
    records: commands.length,
    write(bytes, at, base) {
      const pointers: number[] = [];
      laid.forEach((one, k) => {
        const start = base + recordAt[k]!;
        const record = irBuildRecord({
          periodNs: one.periodNs,
          start,
          encoding: IR_CLASS_STREAM,
          // Once, held and tail per group, section 127; the tail is the release where the code names one.
          pointers: one.groups.flatMap((group) => [
            base + group.once,
            group.held === undefined ? 0 : base + group.held,
            group.release === undefined ? 0 : base + group.release,
          ]),
        });
        bytes.set(record.bytes, at + recordAt[k]!);
        pointers.push(record.pointer);
      });
      let offset = 0;
      for (const block of blocks) {
        bytes.set(block, at + offset);
        offset += block.length;
      }
      return pointers;
    },
  };
}

/**
 * A code held as pulses as a record's groups, each run its block word for word, `learnedBlock`: the code as stated, with
 * none of the composer's per command parameters, which are refused rather than left out.
 */
function learnedGroups(
  command: ComposeCommand,
  learned: ComposeLearned,
): { periodNs: number; groups: { once: Uint8Array; held?: Uint8Array; release?: Uint8Array }[] } {

  const tuned = command.holdMs !== undefined
    || command.leadInUs !== undefined
    || command.heldDelayUs !== undefined
    || command.heldPaceUs !== undefined;
  if (tuned) throw new ComposeError(`${command.stated} is a code held as pulses, and how it is sent is built as its runs state it`);
  if (learned.groups.length === 0) throw new ComposeError(`${command.stated} is a code held as pulses with no run`);

  const block = (run: readonly Pulse[], what: string): Uint8Array => readableBlock(learnedBlock(run), `the ${what} of ${command.stated}`);

  return {
    periodNs: learned.periodNs,
    groups: learned.groups.map((group) => ({
      once: block(group.once, 'first run'),
      ...(group.held === undefined ? {} : { held: block(group.held, 'held run') }),
      ...(group.release === undefined ? {} : { release: block(group.release, 'release run') }),
    })),
  };

}

/**
 * **Why one command's record cannot be built**, in the composer's own words, or undefined where it can: the record
 * built as `composeIrGroup` builds every record, by the one derivation, and thrown away. Asked before anything is
 * composed by a check of a person's tuning of a command, `RecipeSending`, R89, so the words a document is refused with
 * beforehand are the ones the composer would refuse it with: a hold shorter than one press, a hold on a family with no
 * stated segment lengths, a held block demanded of a family that has none, a wait or a pace for a held key on a record
 * that does not repeat or not longer than the frames it is counted over, and a block too long for this library to read
 * back.
 */
export function commandRecordRefusal(command: ComposeCommand): string | undefined {
  try {
    irGroupContent([command]);
  } catch (error) {
    if (error instanceof ComposeError) return error.message;
    throw error;
  }

  return undefined;

}

/**
 * Add one device group to base slot 5: records and blocks below the section, one pointer at the
 * table's end, and the count bumped.
 *
 * Two relocations, in an order where the container stays parseable in between: first the hole for
 * the content, whose bytes are unreferenced filler until the table names them, then three bytes at
 * the table's own end for the pointer. The intermediate state matters because each relocation runs
 * the full census on what it is given.
 */
export function composeIrGroup(
  c: Container, commands: readonly ComposeCommand[],
): ComposedGroup {
  if (commands.length === 0) throw new ComposeError('a device with no commands is not a device');
  if (c.architecture === undefined) throw new ComposeError('the container states no architecture');
  const slot = archSlot(c.architecture, IR_TABLE_SLOT);
  // An empty table is one, in a configuration with no device yet.
  const table = c.pointerArrayAt(slot, true);
  if (table === undefined) throw new ComposeError('base slot 5 does not read as a group table');
  const content = irGroupContent(commands);
  const arrayAt = content.size;
  const holeSize = arrayAt + 3 + 3 * commands.length;

  // The hole goes exactly where the group arrays end and the section begins, so the new group sits
  // where every existing one does, immediately below the table.
  const at = table.start;
  const first = relocate(c, at, holeSize);
  const base = c.flashBase + at;
  const array = new Writer(3 + 3 * commands.length).u8(0).u16(commands.length);
  for (const pointer of content.write(first.bytes, at, base)) array.u24(pointer);
  first.bytes.set(array.bytes, at + arrayAt);

  // The table entry: three bytes at the table's end, then the count. The middle parse is what lets
  // the second relocation run its census on a container whose every reader still answers.
  const bytes = restamped(appendTableEntries(parse(first.bytes), slot, [base + arrayAt]));
  return { bytes, group: table.values.length, records: commands.length };
}

/**
 * Put one device's records into an **empty** group the table already holds, rather than appending a group:
 * the table keeps its count and every other group its index, and the empty group's own array grows in place.
 *
 * **Why a second way in.** Every architecture here sizes the infrared table to the configuration, one group
 * per device, so a device composed onto one is appended, `composeIrGroup`; the Harmony 300 and 350 allocate it
 * at the model's maximum, eight groups on a 350 and four on a 300 in every compile of Logitech's current service (a
 * 350 compile from 2017 holds seven, `test/families/harmony-300-350/noscreenempty.test.ts`), the unused ones empty arrays of three bytes,
 * and which group a device takes is the place of the key it sits on, `reference/architectures/harmony-300-350/
 * memory.md`. So a device there goes into a group that already exists, at an index the caller chooses. Nothing
 * in this names a remote: it is the generic half, and the family that allocates its table that way chooses the
 * group, `families/harmony-300-350/`. Run on the Harmony 350's compiles only, the one family with empty groups.
 *
 * **Two relocations, each leaving a container the census can walk**, as `composeIrGroup`'s are: first the
 * blocks and records, as one hole where the group arrays begin, so they sit after every record of the table,
 * unreferenced filler until the array names them; then `3 * records` bytes inside the empty array, just past its
 * count, which moves every later array up, the next array's pointer landing exactly at the cut and moving with
 * it, and moves nothing below. The records lie below the second cut, so their pointers stand as written.
 */
export function fillIrGroup(c: Container, group: number, commands: readonly ComposeCommand[]): ComposedGroup {
  if (c.architecture === undefined) throw new ComposeError('the container states no architecture');
  const groups = irGroups(c);
  if (groups === undefined) throw new ComposeError('base slot 5 does not read as a group table');
  const target = groups[group];
  if (target === undefined) throw new ComposeError(`the infrared table holds ${groups.length} groups, so there is no group ${group}`);
  if (target.addresses.length !== 0) {
    throw new ComposeError(`group ${group} holds ${target.addresses.length} records already, so a device cannot be put there`);
  }
  const content = irGroupContent(commands);

  // 1. The blocks and records where the arrays begin.
  const arraysStart = Math.min(...groups.map((one) => one.start));
  const first = relocate(c, arraysStart, content.size);
  const pointers = content.write(first.bytes, arraysStart, c.flashBase + arraysStart);
  const between = parse(first.bytes);

  // 2. The empty array grows by one pointer per record, and its count says so.
  const moved = irGroups(between)?.[group];
  if (moved === undefined || moved.addresses.length !== 0) throw new ComposeError(`group ${group} stopped reading as empty`);
  const second = relocate(between, moved.start + 3, 3 * pointers.length);
  const array = new Writer(2 + 3 * pointers.length).u16(pointers.length);
  for (const pointer of pointers) array.u24(pointer);
  second.bytes.set(array.bytes, moved.start + 1);
  return { bytes: restamped(second.bytes), group, records: pointers.length };
}
