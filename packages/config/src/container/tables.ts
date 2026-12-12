/**
 * Three more sections, each a count prefixed pointer array over fixed size records, ported from
 * `src/harmony/gspm.py`: the timer table (base slot 12), the parameter block (15)
 * and the touch screen hit map (17).
 *
 * They are grouped because they share the property that makes them safe to claim: a record's size
 * is stated by the format, not inferred from the distance to the next one. That is what base slot
 * 5's records lack, which is why the accounting claims these and not those.
 *
 * Base slot 16, the number sender, **is** here although every config **found** carries a count of
 * zero for it: a config **made** with three favourite channels on a Harmony One, compiled by
 * Logitech's own service, carries one record. Absent from every config found is not absent from every
 * config, which holds for the three unused infrared encoding classes as well.
 */
import { Container, POINTER_SIZE, rawSlotOf } from './gspm.ts';
import type { Instruction } from './gspm.ts';
// Types only: `frame.ts` imports this module, and a type import is erased, so it closes no cycle.
import type { ContainerPiece, PieceRef } from '../assembly/frame.ts';
import { u16, u24, u8 } from '../support/bytes.ts';
import { countedPointers } from './valuemap.ts';

export const TIMER_SLOT = 12;
export const TIMER_RECORD_LENGTH = 7;
export const PARAMETER_SLOT = 15;
export const TOUCH_MAP_SLOT = 17;
/** The one architecture where that slot is a touch map. Everywhere else it names the picture bank. */
export const TOUCH_MAP_ARCHITECTURE = 12;
export const TOUCH_AREA_LENGTH = 12;
/**
 * Where an area's back pointer to itself sits, which is what makes the twelve byte reading self
 * checking. Named because `growth.ts` counts it as a pointer and a literal 9 in two files is two
 * copies of one layout.
 */
export const TOUCH_AREA_SELF_AT = 9;
export const TIMER_KIND_SCHEDULED = 0x01;
export const NUMBER_SENDER_SLOT = 16;
/**
 * First digit, middle digits, last digit, at fixed byte offsets in the record. The first sits right after the
 * fourteen bytes the consumer reads in sequence before it indexes anything, `1 + 3 + 1 + 3 + 3 + 3`, which is the
 * closure for the layout: the record is one structure rather than two that happen to be adjacent.
 */
export const NUMBER_SENDER_DIGIT_TABLES = [14, 17, 20] as const;
export const NUMBER_SENDER_DIGITS = 10;
/** `0x14 + 3`, the last of the three pointers plus its own width. */
export const NUMBER_SENDER_RECORD_LENGTH = 23;
export const NUMBER_SENDER_TABLE_LENGTH = 3 * NUMBER_SENDER_DIGITS;

export interface Timer {
  address: number;
  kind: number;
  /** Seconds, for the scheduled kind. Clamped to sixteen bits by the firmware, with no error. */
  duration: number;
  /** The single action list instruction queued when it expires. Not a list: one instruction. */
  instruction: { opcode: number; operand: number };
}

export interface Table<T> {
  records: T[];
  /** The section's own pointer array, for the accounting. */
  start: number;
  length: number;
}

/**
 * Base slot 12: `u8 count` then `u24 address[count]`, and at each address
 * `{ u8 kind; u24 duration; u24 instruction }`.
 */
export function timers(c: Container): Table<Timer> | undefined {
  const slot = rawSlotOf(c, TIMER_SLOT);
  if (slot === undefined) return undefined;
  const table = countedPointers(c, slot, 1);
  if (table === undefined) return undefined;
  const records: Timer[] = [];
  for (const address of table.values) {
    const off = c.blobOffsetOf(address);
    if (off === undefined || off + TIMER_RECORD_LENGTH > c.blob.length) return undefined;
    records.push({
      address,
      kind: u8(c.blob, off),
      duration: u24(c.blob, off + 1),
      instruction: { operand: u16(c.blob, off + 4), opcode: u8(c.blob, off + 6) },
    });
  }
  return { records, start: table.start, length: table.length };
}

/**
 * The operand of the `0x1F` instruction every arch 14 screen light list opens with. `0xE9` reads as
 * "split the low byte into three fields and act on them"; the Harmony 700's 2.8 and the
 * Harmony 600's 0.2 builds read further say `0x10` is the second light, the keypad's backlight (seen on a
 * Harmony 700 on 2.8), set to off, `reference/config-format/actions.md`. What is measured is which timer's list opens with
 * it, and what changing that timer does.
 */
export const SCREEN_LIGHT_STEP = 0xe910;
/** Where `screenLightTimer` reads the screen light, arch 14 (Harmony 600, 650 and 700); its docstring says why not elsewhere. */
export const SCREEN_LIGHT_STEP_ARCHITECTURES: ReadonlySet<number> = new Set([14]);

/**
 * Which base slot 12 timer holds how long an arch 14 remote's screen stays lit, as an index.
 *
 * **Measured on the Harmony 650**: its timer 1 held 8 seconds, and writing 20 and then 10
 * made the screen stay lit for about 20 and then about 10. Logitech's MyHarmony calls the setting
 * `GlowTime` for a Harmony 600, and `calibration_h600` was compiled in the session that saved its
 * settings saying 20, which is also the default, with this timer at 20 where every other arch 14
 * compiled configuration has 8 or 10. So that case fixes the units and the field, not a choice.
 *
 * Two timers on every arch 14 user configuration queue a list that opens with `SCREEN_LIGHT_STEP`,
 * the two arms of one test of state variable 9, and the screen light is the **lower** index of the
 * two. That choice is fitted: the 650 and the calibration configuration are the only cases where
 * the two differ, and on both the lower one is the one that moved. On `h600_config` and the Harmony
 * 700's two configurations both hold 10, so there the index is the rule's pick and not a
 * measurement, though the seconds are right either way. The configuration's own lists say when the
 * other arm is taken, where state variable 9 is 2, and the 2.8 and 0.2 builds read that variable as a
 * level from a measurement, `reference/config-format/state.md`; which index is which arm is still the
 * fit.
 *
 * Returns undefined off arch 14, **deliberately and not for want of a pattern**: arch 8 and arch 10
 * carry the same pair on every user configuration, unmeasured, the Harmony 525 has one such timer
 * and the Harmony One none of this shape. Firmware embedded containers have no timers, so it answers nothing
 * there. **The Harmony One has a pair of another shape**, two timers queueing two lists of the same content,
 * and its ten second one is the screen light, measured on the spare One: `oneScreenLightTimer` in the One family.
 */
export function screenLightTimer(c: Container): number | undefined {
  if (c.architecture === undefined || !SCREEN_LIGHT_STEP_ARCHITECTURES.has(c.architecture)) return undefined;
  const table = timers(c);
  const lists = c.actionLists();
  if (table === undefined || lists === undefined) return undefined;
  const pair = table.records.flatMap((timer, index) => {
    if (timer.instruction.opcode !== 0x7f) return [];
    const first = lists[timer.instruction.operand]?.[0];
    return first?.opcode === 0x1f && first.operand === SCREEN_LIGHT_STEP ? [index] : [];
  });
  // Two on every arch 14 user configuration read. Anything else is a shape this reading has not seen, so
  // it answers nothing rather than guessing which of three, or of one, is the screen light.
  return pair.length === 2 ? pair[0] : undefined;
}

/** One of a record's three digit tables: ten instructions, indexed by the digit. */
export interface DigitTable {
  address: number;
  instructions: Instruction[];
}

/**
 * One base slot 16 record: a **method for sending a number**, not a number.
 *
 * The firmware adds `base` to the value it was handed, converts the sum to packed decimal by repeated
 * subtraction of 10000, 1000, 100 and 10, and queues one instruction per digit, taken from the first,
 * middle or last table according to where the digit sits. `digits` is a floor that the conversion
 * raises to however many digits the value needs.
 *
 * **That a record is a method is the thing the first sample settled.** Three favourite channels
 * produce **one** record, and the three numbers live in three action lists that each load a constant
 * and hand it to this record. Had a record been a channel, the count would have been three.
 */
export interface NumberSender {
  address: number;
  /**
   * Bits 1 and 2 set the threshold the packed decimal value is compared against before `prefix`
   * fires, `0x0100` and `0x0010`, so a hundred and ten; with neither the threshold is `0xFFFF` and it
   * never fires. Bit 0 makes the prefix consume one of the digits. Bits above 2 are unread.
   */
  flags: number;
  /** Added to the value before conversion. */
  base: number;
  /** Minimum digit count, a floor rather than a width. */
  digits: number;
  /** Queued before anything else. NULL in the one sample. */
  prologue: Instruction;
  /** Queued after the last digit. The television's own `Select` in the one sample. */
  epilogue: Instruction;
  /** Queued before the digits when the value clears the `flags` threshold. */
  prefix: Instruction;
  /** First, middle and last, in that order. Three distinct addresses in the one sample. */
  tables: DigitTable[];
}

/**
 * Base slot 16: `u8 count` then `u24 address[count]`, and at each address a 23 byte record.
 *
 * **The slot is not NULL in a config that has no channels, it is a count of zero**, which this
 * docstring got wrong for its first hour by predicting undefined. Every container in the corpus states
 * this section and gives it one byte; the made sample gives it four, a count and a single pointer. So
 * `undefined` here means the architecture has no such slot or the array could not be read, and an
 * empty `records` means the config declares no method for sending a number. A caller that conflates
 * the two would report a Harmony 890, whose slot mapping is deliberately ungated, as a remote with no
 * channels rather than as a remote nobody has read.
 */
export function numberSenders(c: Container): Table<NumberSender> | undefined {
  const slot = rawSlotOf(c, NUMBER_SENDER_SLOT);
  if (slot === undefined) return undefined;
  const table = countedPointers(c, slot, 1);
  if (table === undefined) return undefined;
  const records: NumberSender[] = [];
  for (const address of table.values) {
    const off = c.blobOffsetOf(address);
    if (off === undefined || off + NUMBER_SENDER_RECORD_LENGTH > c.blob.length) return undefined;
    const tables: DigitTable[] = [];
    for (const at of NUMBER_SENDER_DIGIT_TABLES) {
      const target = c.blobOffsetOf(u24(c.blob, off + at));
      if (target === undefined || target + NUMBER_SENDER_TABLE_LENGTH > c.blob.length) return undefined;
      const instructions: Instruction[] = [];
      for (let d = 0; d < NUMBER_SENDER_DIGITS; d += 1) {
        instructions.push({
          operand: u16(c.blob, target + 3 * d),
          opcode: u8(c.blob, target + 3 * d + 2),
        });
      }
      tables.push({ address: u24(c.blob, off + at), instructions });
    }
    records.push({
      address,
      flags: u8(c.blob, off),
      base: u24(c.blob, off + 1),
      digits: u8(c.blob, off + 4),
      prologue: { operand: u16(c.blob, off + 5), opcode: u8(c.blob, off + 7) },
      epilogue: { operand: u16(c.blob, off + 8), opcode: u8(c.blob, off + 10) },
      prefix: { operand: u16(c.blob, off + 11), opcode: u8(c.blob, off + 13) },
      tables,
    });
  }
  return { records, start: table.start, length: table.length };
}

/**
 * Base slot 16's table built from the records it names, the encoder beside `numberSenders` above:
 * `u8 count` then a three byte address per record, each a reference the frame writes once the records
 * are placed. So no favourite channel sent as a number is one byte, a count of zero and not a NULL slot,
 * the form `reference/config-format/state.md` states for a configuration with no channels; one record is four, section
 * 154's sample. The same shape on every architecture that has the slot, so it is no family's;
 * the four slot family's empty configuration still writes its empty form inline, `families/harmony-600-650-700/empty.ts`.
 *
 * The records stay what they are: building them is a favourite channel's composer's, which there is not
 * yet, so a caller hands over the pieces the configuration holds, in the order its table names them.
 */
export function numberSenderTable(records: readonly ContainerPiece[]): ContainerPiece {
  // The count is one byte, so 255 methods is the most a table can name. A method is one per device that
  // takes a number and not one per channel, so no configuration comes near it.
  if (records.length > 0xff) throw new RangeError(`${records.length} number senders do not fit a one byte count`);
  const bytes = new Uint8Array(1 + POINTER_SIZE * records.length);
  bytes[0] = records.length;
  const refs: PieceRef[] = records.map((to, k) => ({ at: 1 + POINTER_SIZE * k, to, offset: 0 }));
  return { bytes, refs, owner: 'slot-16-table' };
}

/**
 * The band of `0x1F` that hands the accumulator to a number sender, the operand's low byte naming the record:
 * `1F F3rr`. Read on the Harmony 880 and 885 images, `reference/config-format/state.md` "Base slot 16", and what every
 * favourite channel sent as a number in Logitech's compiles of a Harmony One, a Harmony 650 and a Harmony 300 and 350
 * runs after loading its number, `7A n`.
 */
export const NUMBER_SENDER_BAND = 0xf3;

/** One number sender record as a builder states it, the fields `NumberSender` reads. */
export interface NumberSenderSpec {
  readonly flags: number;
  /** The minimum digit count, a floor the conversion raises to the digits a value needs. */
  readonly digits: number;
  /** Queued after the last digit; absent is the NULL instruction. */
  readonly epilogue?: Instruction;
  /** The ten instructions of a digit table, by digit. The record names three tables, each a copy of these. */
  readonly table: readonly Instruction[];
}

/**
 * **A number sender record and its three digit tables, as pieces**, the encoder beside `numberSenders`: the record's
 * fields as `NumberSender` reads them, base, prologue and prefix zero, and its three table pointers references to three
 * tables of the same ten instructions. Every record in Logitech's compiles read holds its base, prologue and prefix
 * zero and three identical tables at three addresses, on the Harmony One and the Harmony 650 alike, so the encoder
 * writes no other shape. The tables come first, in the order the record names them, which is the order a compile parks
 * them in, then the record; a caller places them in the body and names the record in base slot 16's table,
 * `numberSenderTable`.
 */
export function numberSenderPieces(spec: NumberSenderSpec): { tables: ContainerPiece[]; record: ContainerPiece } {

  if (spec.table.length !== NUMBER_SENDER_DIGITS) {
    throw new RangeError(`a digit table holds ${NUMBER_SENDER_DIGITS} instructions, not ${spec.table.length}`);
  }

  // Each instruction as the reader takes it, the operand's two bytes then the opcode.
  const instruction = (bytes: Uint8Array, at: number, one: Instruction | undefined): void => {
    if (one === undefined) return;
    bytes[at] = one.operand & 0xff;
    bytes[at + 1] = (one.operand >> 8) & 0xff;
    bytes[at + 2] = one.opcode & 0xff;
  };

  const tables = NUMBER_SENDER_DIGIT_TABLES.map((): ContainerPiece => {
    const bytes = new Uint8Array(NUMBER_SENDER_TABLE_LENGTH);
    spec.table.forEach((one, d) => instruction(bytes, POINTER_SIZE * d, one));
    return { bytes, refs: [], owner: 'slot-16-digits' };
  });

  const bytes = new Uint8Array(NUMBER_SENDER_RECORD_LENGTH);
  bytes[0] = spec.flags & 0xff;
  bytes[4] = spec.digits & 0xff;
  instruction(bytes, 8, spec.epilogue);
  const refs: PieceRef[] = NUMBER_SENDER_DIGIT_TABLES.map((at, k) => ({ at, to: tables[k]!, offset: 0 }));

  return { tables, record: { bytes, refs, owner: 'slot-16-record' } };

}

export interface ParameterGroup {
  address: number;
  values: number[];
  /** `1 + 2 * values.length`, stated by the group's own entry count. */
  length: number;
}

/**
 * Base slot 15: one of the six recognised pointer arrays, over `{ u8 entries; u16 value[] }`.
 *
 * The firmware demands the section's count and every group's length, and silently substitutes
 * compiled in defaults for a group whose length differs, so neither is cosmetic.
 *
 * **The body shape is per architecture and arch 10 is off the list.** The four architectures this reader was written
 * against share the shape. On arch 10 (Harmony 890 and 895) they do not: all **fourteen** bodies read as exactly two
 * entries and five bytes on both containers, where arch 8's nine vary between one and fourteen entries, and two of the
 * fourteen then claim the same bytes. A count that is the same on every group of every container is a **constant**
 * being read as a count, and the overlap is the proof rather than the suspicion.
 *
 * So the arch 10 bodies are refused and the shape is open. What is not open is that raw slot 18 is
 * base slot 15: its array reads, 14 groups against a Harmony 880's 9, and the alternative was tested
 * and refused. Its leading constant 2 is the same byte base slot 14's records open with, which is what
 * made that worth testing, and its targets decode as screen programs 13 of 73 times.
 */
export const PARAMETER_BODY_ARCHITECTURES: ReadonlySet<number> = new Set([8, 9, 12, 14]);

export function parameterGroups(c: Container): ParameterGroup[] | undefined {
  if (c.architecture === undefined) return undefined;
  if (!PARAMETER_BODY_ARCHITECTURES.has(c.architecture)) return undefined;
  const slot = rawSlotOf(c, PARAMETER_SLOT);
  if (slot === undefined || slot >= c.sections.length) return undefined;
  const section = c.sections[slot];
  if (section === undefined || section.isNull) return undefined;
  const addresses = c.pointerArray(slot);
  if (addresses === undefined) return undefined;
  const out: ParameterGroup[] = [];
  for (const address of addresses) {
    const off = c.blobOffsetOf(address);
    if (off === undefined || off >= c.blob.length) return undefined;
    const entries = u8(c.blob, off);
    if (off + 1 + 2 * entries > c.blob.length) return undefined;
    const values: number[] = [];
    for (let i = 0; i < entries; i += 1) values.push(u16(c.blob, off + 1 + 2 * i));
    out.push({ address, values, length: 1 + 2 * entries });
  }
  return out;
}

/**
 * Architecture to group index to the length that architecture's firmware demands.
 *
 * Read off the call sites of the guard routine, `0x0F8F0` on the Harmony 700, `0x23262` on the
 * Harmony One and `0x10E1A` on the Harmony 885, so these are what the code compares against rather
 * than what the corpus happens to carry. A group absent from a row has no call site on the image that
 * was read, which is not a length of zero. Arch 9 (Harmony 525) has no row because its guard has not
 * been read, and arch 10 (Harmony 890 and 895) because no image of it exists. Arch 8's row was added
 * by `tests/harmony_880_885/test_harmony_885_parameters.py`, which decodes it out of the 885's image and the 720's.
 *
 * **Here as well as in `src/harmony/gspm.py`**, since TypeScript owns the codec and the whole write
 * path, and this is the one rail whose failure is **silent**. It is the same table and not a second
 * derivation: `TheTwoParameterGroupTablesAgree` compares them entry for entry, so the two copies
 * cannot drift.
 */
export const PARAMETER_GROUP_COUNTS: ReadonlyMap<number, ReadonlyMap<number, number>> = new Map([
  [14, new Map([[0, 1], [1, 4], [2, 1], [3, 4], [5, 14], [6, 14], [7, 1]])],
  // The site that reads groups 5 and 6 is one routine with two arms, the one that falls through and
  // the one behind a `BRA`, so a scan of one arm misses group 6. Both demand sixteen.
  [12, new Map([[0, 1], [1, 6], [4, 6], [5, 16], [6, 16], [7, 1], [9, 6], [10, 8]])],
  // Arch 8 (Harmony 880 and 885): nine call sites, groups 5 and 6 again one site with two arms, and no
  // call site for group 3, which every configuration carries anyway.
  [8, new Map([[0, 1], [1, 6], [2, 1], [4, 6], [5, 14], [6, 14], [7, 1], [8, 2]])],
]);

/**
 * Whether every group the firmware knows about is the length it demands.
 *
 * `undefined` when no firmware for this architecture has been read, which is arch 9 (Harmony 525)
 * and arch 10 (Harmony 890 and 895), and when the groups cannot be read at all. **A writer that gets
 * this wrong is not refused by the remote**: the subsystem quietly uses its compiled in defaults, so
 * the config runs and one subsystem ignores it. That is why this is a rail rather than a curiosity,
 * and why it belongs in front of a write rather than in a reader's report.
 */
export function parameterGroupLengthsMatch(c: Container): boolean | undefined {
  if (c.architecture === undefined) return undefined;
  const wanted = PARAMETER_GROUP_COUNTS.get(c.architecture);
  const groups = parameterGroups(c);
  if (wanted === undefined || groups === undefined) return undefined;
  for (const [index, length] of wanted) {
    const group = groups[index];
    if (group === undefined || group.values.length !== length) return false;
  }
  return true;
}

/** Which group carries the display light band's continuation, and where in it the two readers look. */
export const LIGHT_BAND_GROUP = 9;
/** Band 3's pair of device levels, at `4 * band` past the cursor, which is past the declared entries. */
export const LIGHT_BAND_PAIR_AT = 12;
export const LIGHT_BAND_PAIR_LENGTH = 4;
/** The two bit field table, addressed as `0x10 + 4 * flag + (selector >> 2)`. */
export const LIGHT_BAND_FIELDS_AT = 16;
export const LIGHT_BAND_FIELDS_LENGTH = 8;

export interface LightBandExtras {
  /** Band 3's two `u16` device levels, which the group's own entry count does not cover. */
  pair: { address: number; length: number; values: number[] };
  /** Sixteen two bit fields per value of the flag, eight bytes, all of which the band indexes. */
  fields: { address: number; length: number; bytes: number[] };
}

/**
 * What the `0x3F` band `0xC0` state machine reads past base slot 15 group 9's declared entries.
 *
 * The group's header declares six entries and two sites read further: `0x249A0` adds `4 * band` to
 * the cursor, so band 3 reads bytes 12 to 15 of a twelve byte body, and `0x2492E` reads a single
 * byte at `0x10 + 4 * flag + (selector >> 2)` and extracts the two bit field `selector & 3`.
 * Twelve bytes, both readers, nothing left over.
 *
 * **This exists so the byte accounting does not attribute those twelve by position.** A catch-all
 * owner filling every unclaimed byte between the lowest group and the pointer array, with no cap and
 * no content test, would swallow the bytes a group with a zeroed entry count stops claiming, and the
 * accounting would still report 100.00%. The offsets here are the firmware's own, so what would be
 * inferred from what was left over is stated and can be wrong.
 *
 * **Gated on the architecture, not on the group existing.** Arch 8 (Harmony 880) and arch 14
 * (Harmony 600 and 700) carry nine groups and arch 9 (Harmony 525) five, but arch 10 (Harmony 890 and
 * 895) declares **fourteen** in base slot 15, so group 9 exists on a remote whose firmware nobody has
 * read, and both offsets below are Harmony One addresses: a per architecture table answers only for
 * the architecture it was measured on.
 *
 * It does **not** check the twelve bytes are unclaimed, deliberately: a collision with another group
 * is what the accounting's overlap detector is for, and a reader that consults what is already taken
 * would hide one.
 */
export const LIGHT_BAND_ARCHITECTURES: ReadonlySet<number> = new Set([12]);

export function lightBandExtras(c: Container): LightBandExtras | undefined {
  if (c.architecture === undefined || !LIGHT_BAND_ARCHITECTURES.has(c.architecture)) return undefined;
  const groups = parameterGroups(c);
  const group = groups?.[LIGHT_BAND_GROUP];
  if (group === undefined) return undefined;
  const body = c.blobOffsetOf(group.address);
  if (body === undefined) return undefined;
  // Past the count byte, so an offset the firmware computes from its cursor is an offset from here.
  const cursor = body + 1;
  const end = cursor + LIGHT_BAND_FIELDS_AT + LIGHT_BAND_FIELDS_LENGTH;
  if (end > c.blob.length) return undefined;
  const pairAt = cursor + LIGHT_BAND_PAIR_AT;
  const fieldsAt = cursor + LIGHT_BAND_FIELDS_AT;
  return {
    pair: {
      address: group.address + 1 + LIGHT_BAND_PAIR_AT,
      length: LIGHT_BAND_PAIR_LENGTH,
      values: [u16(c.blob, pairAt), u16(c.blob, pairAt + 2)],
    },
    fields: {
      address: group.address + 1 + LIGHT_BAND_FIELDS_AT,
      length: LIGHT_BAND_FIELDS_LENGTH,
      bytes: [...c.blob.slice(fieldsAt, fieldsAt + LIGHT_BAND_FIELDS_LENGTH)],
    },
  };
}

export interface TouchArea {
  x: number;
  width: number;
  y: number;
  height: number;
  /** The key code a hit reports. */
  code: number;
  /** The record's own address, which is what makes the twelve byte reading self checking. */
  self: number;
  address: number;
}

export interface TouchPage {
  address: number;
  areas: TouchArea[];
  /** The page's own `u8 count` plus its pointers. */
  start: number;
  length: number;
}

/**
 * Base slot 17: `u8 pages`, `u24 page[]`, each page `u8 areas`, `u24 area[]`, each area twelve
 * bytes of `{ u16 x; u16 width; u16 y; u16 height; u8 code; u24 self }`.
 *
 * Arch 12 only, and the firmware answers a touch with the **first** rectangle the point falls in,
 * so a page's order is data rather than presentation.
 *
 * **The architecture gate is enforced here.** Elsewhere base slot 17 names the picture bank, and
 * reading it anyway answers "no touch pages" where the truth is "not a touch map"; a nonzero leading
 * byte in front of a picture bank would then fabricate areas out of pixels.
 */
/**
 * Where base slot 17 begins, whatever it holds there.
 *
 * Exists because `touchPages` is gated on arch 12, and the two callers that account for that slot
 * still need its offset on the architectures where it names the picture bank instead.
 */
export function touchMapStart(c: Container): number | undefined {
  const slot = rawSlotOf(c, TOUCH_MAP_SLOT);
  if (slot === undefined) return undefined;
  const section = c.sections[slot];
  if (section === undefined || section.address === 0) return undefined;
  return c.blobOffsetOf(section.address);
}

export function touchPages(c: Container): Table<TouchPage> | undefined {
  if (c.architecture !== TOUCH_MAP_ARCHITECTURE) return undefined;
  const slot = rawSlotOf(c, TOUCH_MAP_SLOT);
  if (slot === undefined) return undefined;
  const table = countedPointers(c, slot, 1);
  if (table === undefined) return undefined;
  const pages: TouchPage[] = [];
  for (const address of table.values) {
    const off = c.blobOffsetOf(address);
    if (off === undefined || off >= c.blob.length) return undefined;
    const count = u8(c.blob, off);
    if (off + 1 + 3 * count > c.blob.length) return undefined;
    const areas: TouchArea[] = [];
    for (let k = 0; k < count; k += 1) {
      const at = u24(c.blob, off + 1 + 3 * k);
      const p = c.blobOffsetOf(at);
      if (p === undefined || p + TOUCH_AREA_LENGTH > c.blob.length) return undefined;
      // The back pointer at +0x09 is what makes the twelve byte reading self checking, and until
      // now nothing compared it: the field was read, documented as the closure, and never used as
      // one. It holds on all 977 areas in the corpus, so this refuses nothing that was being read.
      if (u24(c.blob, p + TOUCH_AREA_SELF_AT) !== at) return undefined;
      areas.push({
        x: u16(c.blob, p),
        width: u16(c.blob, p + 2),
        y: u16(c.blob, p + 4),
        height: u16(c.blob, p + 6),
        code: u8(c.blob, p + 8),
        self: u24(c.blob, p + TOUCH_AREA_SELF_AT),
        address: at,
      });
    }
    pages.push({ address, areas, start: off, length: 1 + 3 * count });
  }
  return { records: pages, start: table.start, length: table.length };
}
