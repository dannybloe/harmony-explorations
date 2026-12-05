/**
 * Turning a code stated as a protocol name and a number into the rhythm a remote sends.
 *
 * **This is the step between Logitech's device database and a config.** Their catalogue gives
 * `G:Sony 12 Bit:()(0x910)():3`, a family and a number, and never the rhythm: the raw field was null on
 * all 419 commands ever fetched from it. A config holds durations. Section 152 measured that the
 * durations of a code can be copied off any other code of the same **appliance**, exactly, which serves a
 * config that already drives it and cannot serve a document starting from nothing. `protocols.ts` is the
 * measured table that removes the sibling, and this is the lookup and the encoder over it.
 *
 * **It sits beside `irframe.ts` rather than inside it** for one reason: the generated table imports a type
 * from that file, so putting the lookup there would make the pair circular. Nothing else is different, and
 * `pulsesOfFrame` is still the only thing that turns bits into pulses.
 *
 * **Where it stops is where the evidence stops.** A record holds the frame several times over with gaps
 * between the copies, and none of that follows from the bits, 140 distinct shapes across the corpus. So
 * this returns the frame and a caller that wants a whole block still has to decide the rest.
 *
 * **And back.** A biphase code's number cannot be read off its durations without its family's lead in and polarity,
 * which are this table's, so `codeReadings`, and `recordKey`, `recordNumber` and `biphaseNumber` over it, read a stored
 * code's number through the same rows and the same encoders a build of the code goes through: one derivation for the
 * reading and the building. `keycodeKeys` writes a catalogue keycode in the same keys.
 */
import { fieldsKey, keycodeFrameKey, keycodeNumbers, keycodeOfOneCopy } from '../catalogue/catalogue.ts';
import type { Container } from '../container/gspm.ts';
import { irCarrier, irHeaderPointers, irSentWords } from './ir.ts';
import { pulsesOfWords } from './irda.ts';
import {
  GAP_US,
  frameSegments,
  framesOfPulses,
  fromFirstMark,
  mergedIntervals,
  pulsesOfBiphaseFrame,
  pulsesOfBlock,
  pulsesOfCellFrame,
  pulsesOfFrame,
  pulsesOfLongToggle,
  pulsesOfQuad,
  segmentGapUs,
  type BiphaseTimings,
  type CellTimings,
  type FrameTimings,
  type IrFrame,
  type LongToggleTimings,
  type Pulse,
} from './irframe.ts';
import { PROTOCOLS, type StatedProtocol } from './protocols.ts';
import { SEGMENT_LENGTHS } from './segmentlengths.ts';

/**
 * One code as Logitech's database states it, read as the grammar it is.
 *
 * **Their string has three slots and two of them hold content**, which is a correction: it is
 * `G:<family>:(<A>)(<B>)(<C>):<n>`, and the first reading here treated slot A as parameters to be
 * skipped and read only slot B. Slot C is empty in all 2921 distinct codes measured.
 *
 * A slot holds a sequence of items joined by `_`, and an item is either a **value**, written with a one
 * digit prefix and hexadecimal digits, or one of three **words**. Over those 2921 codes the sequences
 * that occur are exactly seven:
 *
 * | codes | slot A | slot B | families like |
 * |---|---|---|---|
 * | 1026 | a value | `Repeat` | Toshiba 32 Bit |
 * | 936 | empty | a value | Sony 12 Bit |
 * | 512 | empty | two values | Sharp 15 Bit, Samsung 38 Bit |
 * | 293 | `Start` | a value | JVC 16 Bit |
 * | 119 | empty | three values | Philips Hurd 16 Bit LongToggle |
 * | 28 | empty | `Start`, two values, `Trailer` | MitsubishiO1 Dual 8 16 Bit |
 * | 7 | a value | a value | Pioneer 32 Bit 2 |
 *
 * @privateRemarks
 * **Two things the old reading was getting wrong, and both are the same quiet failure.** Reading slot B
 * alone **refused** every `Toshiba 32 Bit` code, because it found the word `Repeat` where it wanted a
 * number, and Toshiba is the family the most appliances in the census use. And on
 * `G:Pioneer 32 Bit 2:(0xC53A9966)(0xF50A5DA2)():3` it emitted the **second** frame as the whole
 * command, which parses cleanly, comes back from Logitech's own analyser carrying the number it was
 * built from, and sends half of what it should.
 *
 * **The words name what a frame is instead of stating it**, which is why they can be words: `Repeat` is
 * the ditto frame of the protocol concerned, `Start` a lead in sent once before the payload, `Trailer` a
 * closing frame. All three are published behaviour of the protocols they appear on.
 *
 * **The prefix digit names a segment.** Across every code the digits, in order, form exactly four runs:
 * `0`, `00`, `01` and `012`. So it is 0 on a code stating one value, and on a code stating several it
 * ascends from 0 except in the `00` case, which is the families whose values are all the same width. A
 * Harmony Touch's firmware reads it as the id of the segment the value is sent in,
 * `tests/harmony_touch/test_harmony_touch_devices.py`; it is still kept as written rather than normalised.
 */
export type StatedWord = 'Start' | 'Repeat' | 'RepeatStart' | 'Finish' | 'Trailer' | 'Divider'
  | 'Space' | 'LongSpace' | 'Spacer' | 'Spacer2' | 'StopSpacer' | 'SS' | 'LS' | 'LRS';

export interface StatedFrame {
  readonly value: bigint;
  /** The width this value is stated at, from the family's own name. */
  readonly bits: number;
  /** Their position digit as written. What it indexes is unread. */
  readonly index: number;
}

/** One item of a slot: a value, or a word standing in for a frame. */
export type StatedItem =
  | { readonly kind: 'frame'; readonly frame: StatedFrame }
  | { readonly kind: 'word'; readonly word: StatedWord };

/** An infrared code as a configuration states it, by its family and the values it sends, rather than as pulses. */
export interface StatedCode {
  readonly family: string;
  /** Every item both slots state, in the order they are written, which is the order they are sent. */
  readonly items: readonly StatedItem[];
  /** The values alone, which is what an encoder needs. `items` filtered, kept because every caller wants it. */
  readonly frames: readonly StatedFrame[];
  /** The words alone, in order. A code with none of them states every frame it sends. */
  readonly words: readonly StatedWord[];
  /** The first value's width, which is what a code stating one value means by its width. */
  readonly bits: number;
  /**
   * The same items split back into the three slots the code writes them in, always three arrays and any
   * of them possibly empty.
   *
   * @privateRemarks
   * **`items` deliberately loses the boundary and this deliberately keeps it**, because the two answer
   * different questions. An encoder building one transmission wants the flat order, which is the order
   * the frames go out in. A **repeat** wants the boundary: the second slot is the group a remote sends
   * again for as long as the key is held, and section 230 measured a family where it names a different
   * segment from the one the protocol's own default names, so a held block derived from the definition
   * alone sends the wrong lead in.
   */
  readonly groups: readonly (readonly StatedItem[])[];
}

/**
 * The words seen, as a closed set, so a fifteenth one is a refusal rather than a guess.
 *
 * **A word is the name of a segment and not a punctuation mark**, section 233, which is why the set
 * could be grown from three to fourteen without deciding what any of them means: a keycode names its
 * frames by number and its framing by name, and `keyCodeOfStatedCode` looks every one of them up in the
 * definition's own segment list. Measured over the whole catalogue, all fourteen name a segment their
 * family holds on 1158009 of 1158024 occurrences, and the fifteen that do not are refused by that join
 * rather than by this list. So the two checks are deliberately both kept: this one keeps a malformed
 * value such as `0x0x020122` from being read as framing, and the join keeps a word from being sent to a
 * family that has no segment for it.
 */
const WORDS = new Set<string>(['Start', 'Repeat', 'RepeatStart', 'Finish', 'Trailer', 'Divider',
  'Space', 'LongSpace', 'Spacer', 'Spacer2', 'StopSpacer', 'SS', 'LS', 'LRS']);

/** A digit string in the base its family states, which is 16 everywhere but the one quaternary family. */
function valueOf(digits: string, base: number): bigint {
  if (base === 16) return BigInt(`0x${digits}`);
  const radix = BigInt(base);
  return [...digits].reduce((total, one) => total * radix + BigInt(parseInt(one, base)), 0n);
}

/**
 * Read one of Logitech's catalogue codes, or `undefined` where the shape is not one this has seen. The field
 * widths come out of the family's name, and a value that does not fit its width is refused rather than read as a
 * wider frame.
 *
 * @privateRemarks
 * **The widths come out of the family's own name, which is where they put them.** A name stating as
 * many widths as the code states values pairs them in order, which is what "Samsung 16 and 20 Bit" and
 * "MitsubishiO1 Dual 8 16 Bit" need; a name stating one width gives it to every value. The closure is
 * that **no value in the census exceeds the width it is given**, over 2921 codes and 3440 values, and
 * that is what makes the pairing a reading rather than a convention: a wrong pairing would put a 20 bit
 * number in a 16 bit frame somewhere.
 *
 * **A value that does not fit its width is a refusal, not a wider frame.** That check is what found the
 * one family in the census whose digits are not hexadecimal, and it is now what confirms the fix rather
 * than what refuses it: see the base below.
 *
 * **`Galaxis 16 Bit Quad Toggle` writes its digits in base four**, and reading them as hexadecimal
 * overstated every one of its values. This was written up as `Quad` in a family name being the base of
 * its digits<!--superseded-->, which section 231 refutes as a rule about the word: `Quad 5 Bit` names it
 * and states two symbols and five bits. `Galaxis 16 Bit Quad Toggle` is the only family in the
 * census that names it, and under base 16 its three values need 26, 1 and 26 bits against the 16 the name
 * states, so all 69 of its codes were refused. Under base **4**, two bits a digit, all 69 fit, and their
 * digit counts are 1, 7 and 8, an eight digit value being exactly the 16 bits the name claims. Three
 * things hold the reading up. Every digit of every value of every Galaxis code is 0, 1, 2 or 3, 69 of 69.
 * The width check goes from 0 of 69 fitting to 69 of 69, which is the same falsifier that caught the
 * error. And `Quad` cannot be a frame count here, because these codes state **three** values, where the
 * four families naming `Dual` state two.
 *
 * **The name is not the discriminator, and the second family naming `Quad` is what settled it**. This said the name was the discriminator and the digit set only corroboration, and named the
 * condition that would reopen it: a second family naming the word, measured. `Quad 5 Bit` is that family
 * and it is an ordinary two symbol family, five bits, its values plain hexadecimal, so the word carries
 * the base on one family and nothing at all on the other. Logitech's own definition states the base, as
 * the number of cells its frame segment holds, and a caller that has the definition passes it in.
 *
 * **The safeguard named for exactly this case does not bite**, which is the part worth keeping. The
 * argument was that a quaternary reading of hexadecimal digits refuses on the digit set alone, so a
 * wrongly quaternary family would be caught rather than mis-sent. Every digit of every `Quad 5 Bit` code
 * is 0 to 3, so all twenty passed the digit check, and three of the five whose waveform can be built
 * came out as a different number with no refusal anywhere. What caught it was the archive's rendering.
 * The digit set stays as corroboration and is not evidence: six families have codes whose digits all
 * happen to be 0 to 3.
 *
 * A family naming one width and stating two values means the width **across the pair**, which was open
 * here until section 166 read it off the wire: "Samsung 38 Bit" sends one frame of 17 plus 21 bits, the
 * sections' widths summing to exactly the 38 the name states, with each section's final set bit carried
 * structurally. The per value widths are not in the name; they are stated by the rhythm table entry's
 * `sections`, so this reader keeps `bits` as the name's width on every frame of such a code.
 *
 * section 231.
 */
export function statedCode(
  keyCode: string,
  options: {
    /**
     * The width of each value in **bits**, from the definition rather than the name.
     *
     * @privateRemarks
     * **The name is not enough and section 231 is where it stops being enough at all.** For an ordinary
     * family the number before `Bit` is a bit count and is right on 179 of the 202 families that state
     * several values. For one of the 142 families whose cell carries more than one bit it is worth
     * nothing: it is the digit count on 66 of them, the bit count on 4, and neither on 72. Every one of
     * the 142 states its widths in Logitech's own `keycodeFields`, so the definition is the answer and
     * the name is not a fallback for it. `frameWidths` in `archive.ts` is what supplies these.
     */
    readonly widths?: readonly number[];
    /**
     * How many bits one digit of this code's values carries, from the definition rather than the name.
     *
     * @privateRemarks
     * **The name is a guess and it is wrong for one family in two**. `Quad` in a family
     * name is the base of its digits on `Galaxis 16 Bit Quad Toggle` and is nothing of the kind on
     * `Quad 5 Bit`, which states two symbols and five bits and writes its values in hexadecimal: read as
     * quaternary, three of its five renderable codes send another number entirely. Logitech's own
     * definition states it, as the number of cells in the frame segment, so a caller holding the
     * definition passes it and the name's rule is the fallback for a caller holding only a table row.
     *
     * **A list is one entry per field, paired with the values exactly as `widths` is**,
     * because a family can mix the bases: `Grundig 7 Bit Quad` writes a plain bit and then seven
     * quaternary digits, and reading the second field in hexadecimal sends 16 where the appliance is
     * told 4. `frameDigitBases` in `archive.ts` is what supplies these; a single number still means the
     * whole code.
     *
     * section 233; section 231.
     */
    readonly bitsPerDigit?: number | readonly number[];
  } = {},
): StatedCode | undefined {
  const parsed = /^G:([^:]+):\(([^)]*)\)\(([^)]*)\)\(([^)]*)\)/.exec(keyCode);
  if (parsed === null) return undefined;
  const family = parsed[1]!.trim();
  // **The widths are the run of numbers immediately before the word `Bit`**, which is one match and not
  // one per number: "Samsung 16 and 20 Bit" writes `Bit` once for two widths, and a pattern demanding
  // `<number> Bit` finds only the 20 and then gives it to both frames. "MitsubishiO1 Dual 8 16 Bit" is
  // the same shape with the conjunction left out.
  //
  // The run has to start at a word boundary, which is not tidiness: "JVCO1 16 Bit" ends its family name
  // in a digit, so an unanchored run reads "1 16" as two widths and then refuses the code for stating
  // two widths and one frame.
  const stated = /(?:^|\s)((?:\d+\s*(?:and\s+)?)+)Bit/i.exec(family);
  const widths = [...(stated?.[1] ?? '').matchAll(/\d+/g)].map((one) => Number(one[0]));
  // **The base the digits are written in**, which decides nothing but the parse. Two bits a digit is
  // four symbols and anything else is written in hexadecimal.
  //
  // **The definition states it and the family's name only guesses at it**, so the option wins where a
  // caller has the definition: `Quad` in a name means base four on `Galaxis 16 Bit Quad Toggle` and
  // means nothing at all on `Quad 5 Bit`, which states two symbols and five bits and writes its values
  // in hexadecimal. Three of that family's codes came out as another number entirely before this took
  // the definition's word for it. Section 231.
  //
  // **The name's number is a bit count and is never multiplied out**, which is the reading this had
  // wrong for an afternoon: it multiplied by the digit width, on the ground that a family stating its
  // base spells its width in digits. Measured over the 142 families whose cells carry more than one
  // bit, the name is the digit count on 66, the bit count on 4 and **neither** on 72, so it agrees with
  // each reading less often than it disagrees with both and cannot carry either. It does not have to:
  // every one of the 142 states its widths in `keycodeFields`, so a caller holding the definition never
  // needs the name, and `Galaxis 16 Bit Quad Toggle` is one of the four whose name means bits.
  const perDigit = options.bitsPerDigit === undefined
    ? [/\bQuad\b/i.test(family) ? 2 : 1]
    : typeof options.bitsPerDigit === 'number' ? [options.bitsPerDigit] : [...options.bitsPerDigit];
  if (perDigit.length === 0) return undefined;
  // Read in slot order and keep it, since the order is the order the frames go out in. `at` records
  // which slot each item came from, which is all `groups` needs to put the boundary back. The digits
  // are kept as text here and read into a number below, because **which base to read them in depends
  // on how many values the code turned out to state**, section 233, and that is not known yet.
  const raw: ({ digits: string; index: number; at: number } | { word: StatedWord; at: number })[] = [];
  for (const [at, slot] of [parsed[2]!, parsed[3]!, parsed[4]!].entries()) {
    if (slot.trim() === '') continue;
    for (const part of slot.trim().split('_')) {
      if (WORDS.has(part)) { raw.push({ word: part as StatedWord, at }); continue; }
      const value = /^(\d)x([0-9A-Fa-f]+)$/.exec(part);
      if (value === null) return undefined;
      raw.push({ digits: value[2]!, index: Number(value[1]), at });
    }
  }
  const values = raw.filter((one): one is { digits: string; index: number; at: number } =>
    !('word' in one));
  if (values.length === 0) return undefined;
  // The bases pair with the values on the same rule the widths do, and for the same reason: a code
  // stating a whole multiple of the fields is repeating them. Where they do not pair the definition
  // cannot say which field a value belongs to, so the name's single guess is what is left.
  const bases = values.length % perDigit.length === 0 ? perDigit : [/\bQuad\b/i.test(family) ? 2 : 1];
  const base = (at: number): 4 | 16 => (bases[at % bases.length] === 2 ? 4 : 16);
  // **Stated widths are used where they pair with the values and the name's are used otherwise**, which
  // is narrower than it first was and the difference was measured: taking the last stated width for
  // every extra value accepted 39 `Samsung 16 and 20 Bit` codes the name's rule had been refusing, and
  // every one of them disagreed with the archive's rendering. A code stating more values than its
  // definition has fields is a shape nobody has read, so it stays a refusal.
  const stateds = options.widths !== undefined && values.length % options.widths.length === 0
    ? options.widths : undefined;
  // **A name stating no width at all is only a refusal for a caller that needs the name**, section 233.
  // 43 families write no `Bit` in their name, `Philips RC5Ex` and the four `Epson ... Quad` among them,
  // and every one of them states its widths in Logitech's own `keycodeFields`, so refusing them before
  // looking at the definition threw away 8500 codes to save reading a field that was already in hand.
  // A width of zero is still a refusal, since no field sends nothing.
  if (stateds === undefined
    && (widths.length === 0 || (widths.length !== 1 && widths.length !== values.length))) return undefined;
  if (stateds === undefined && widths.some((one) => one === 0)) return undefined;
  // **The widths repeat where a code states a whole multiple of them**, section 232, which is one rule
  // covering two measured cases. `Philips 13 Bit` states one field and codes that state its value three
  // times, and there repeating is the same as taking the only width. `Galaxis 16 Bit Quad Toggle` states
  // three fields and 31 of its codes write out **three repetitions**, nine values, and there repeating
  // is the only reading that gives each value its own field's width: taking the last field for the
  // extras made all nine 14 bits and put 48 spurious intervals on the wire. A count that is not a whole
  // multiple stays a refusal, which is what keeps `Samsung 16 and 20 Bit`'s 39 two-width three-value
  // codes out, every one of which disagreed with the archive's rendering.
  const width = (at: number): number => {
    if (stateds !== undefined) return stateds[at % stateds.length]!;
    return widths.length === 1 ? widths[0]! : widths[at]!;
  };
  let seen = 0;
  let refused = false;
  const items: StatedItem[] = raw.map((one) => {
    if ('word' in one) return { kind: 'word' as const, word: one.word };
    const at = seen++;
    // A quaternary field's digits are 0 to 3 and nothing else, so a digit outside that is a refusal
    // rather than a value read in whichever base happens to accept it. The parse is skipped along with
    // it, since `parseInt('4', 4)` is NaN and would reach the caller as a broken value.
    if (base(at) === 4 && !/^[0-3]+$/.test(one.digits)) {
      refused = true;
      return { kind: 'frame' as const, frame: { value: 0n, bits: width(at), index: one.index } };
    }
    return {
      kind: 'frame' as const,
      frame: { value: valueOf(one.digits, base(at)), bits: width(at), index: one.index },
    };
  });
  if (refused) return undefined;
  const groups: StatedItem[][] = [[], [], []];
  for (const [at, one] of raw.entries()) groups[one.at]!.push(items[at]!);
  const frames = items.flatMap((one) => one.kind === 'frame' ? [one.frame] : []);
  // The check that makes the width pairing a reading rather than a convention. A wrong pairing puts a
  // number in a frame too narrow to hold it, and that is visible; a value read in the wrong base is too.
  //
  // **It applies only where the width came from the family's name**, section 233. Where the caller
  // passed the definition's own widths there is no pairing to check, and a value that overflows one is
  // a statement of Logitech's rather than a misreading of ours: `Microsoft 30 Bit` writes values
  // needing 31 bits on 70 of its commands and `Philips RC6` needs 7 where its field says 6, and their
  // renderer **masks** both to the stated width, agreeing with ours on all 32003 once the refusal is
  // lifted. So the value is cut to the definition's width by `withStatedWidths` rather than refused.
  if (stateds === undefined && frames.some((one) => one.value >= 1n << BigInt(one.bits))) return undefined;
  const words = items.flatMap((one) => one.kind === 'word' ? [one.word] : []);
  return { family, items, frames, words, bits: frames[0]!.bits, groups };
}

/**
 * The entry for a family, at a carrier where one is given.
 *
 * **The carrier is part of the key and that is measured, not tidiness.** SharpO1 48 Bit arrives at 36.4
 * and 38 kHz and its durations came out as two sets until they were split that way, after which each half
 * reproduces every one of its codes to the microsecond. So asking without a carrier is asking for
 * whichever variant was measured over more codes, which is the best guess available and is not the same
 * question.
 */
export function statedProtocol(family: string, periodNs?: number): StatedProtocol | undefined {
  const matches = PROTOCOLS.filter((one) => one.family === family);
  if (periodNs === undefined) {
    return [...matches].sort((a, b) => b.codes - a.codes)[0];
  }
  return matches.find((one) => one.periodNs === periodNs);
}

/**
 * The durations an entry states, in the shape `pulsesOfFrame` takes.
 *
 * `closing` is left out here and filled in per code by `pulsesOfStatedCode`, because on a pulse width
 * protocol it is the gap that pads the frame out to a constant total and therefore depends on how many
 * one bits the code carries. Tabling it would make one protocol look like one protocol per code.
 */
export function timingsOf(entry: StatedProtocol): FrameTimings | undefined {
  // A biphase family has none of these fields, section 162, so there is nothing to build and the
  // caller wants `biphaseOf` instead. Returning `undefined` rather than throwing keeps the two shapes
  // symmetrical: each function answers for its own kind of family and nothing for the other.
  if (entry.header === undefined || entry.flat === undefined || entry.zero === undefined
      || entry.one === undefined || entry.carries === undefined) {
    return undefined;
  }
  return {
    header: [entry.header[0], entry.header[1]],
    flat: entry.flat,
    // `exactOptionalPropertyTypes`, so the field is present or it is not there at all.
    ...(entry.firstMark === undefined ? {} : { firstMark: entry.firstMark }),
    // The set cell's own mark, on the families whose mark rides with the bit, section 170.
    ...(entry.oneMark === undefined ? {} : { oneMark: entry.oneMark }),
    // The cell's own order, on the five families where the other spelling would change the wire,
    // section 230. Carried through here because a table row that loses it emits a wrong waveform in
    // silence, which is the whole defect that field exists to fix.
    ...(entry.carriedFirst === true ? { carriedFirst: true } : {}),
    zero: entry.zero,
    one: entry.one,
    carries: entry.carries,
    // The sectioned form, section 166: the value is one frame sent in sections, the boundary space and
    // the closing each carrying a section's final set bit, so the encoder needs all three together.
    ...(entry.sections === undefined ? {} : { sections: entry.sections,
      sectionSpace: entry.sectionSpace!, closing: entry.closing! }),
  };
}

/** The space that closes a pulse width frame: the frame period minus everything before it. */
export function closingSpace(
  entry: StatedProtocol, bits: number, value: bigint,
): number | undefined {
  if (entry.framePeriod === undefined) return undefined;
  const t = timingsOf(entry);
  if (t === undefined) return undefined;
  let before = t.header[0] + t.header[1];
  for (let i = bits - 1; i >= 0; i -= 1) {
    before += (value >> BigInt(i)) & 1n ? t.one : t.zero;
    if (i > 0) before += t.flat;
  }
  return entry.framePeriod - before;
}

/**
 * The frame a stated code sends, or `undefined` where nothing here knows that family.
 *
 * `undefined` is the answer to keep rather than a fallback: a guessed rhythm is a command that does
 * nothing, presented as one that works, so a family this table does not hold is refused rather than
 * approximated.
 *
 * **The biphase families are in the table and this said they were not**, until 29 August 2026. Four of
 * them are, `Microsoft 30 Bit`, `Kreatel IP 22 Bit`, `Magnavox 13 Bit` and `Philips RC5 13 Bit Toggle`,
 * each carrying a `biphase` shape and each reproducing its own records exactly; `biphaseOf` and the
 * encoder twenty lines below emit them. The dead paragraph named `Microsoft 30 Bit` as the example of
 * what could not be emitted, which is one of the four. It was also attached to the wrong function,
 * describing `pulsesOfStatedCode` from a docstring on the biphase accessor.
 */
/** The entry's biphase shape as the encoder's own type, or `undefined` on a pulse timing family. */
export function biphaseOf(entry: StatedProtocol): BiphaseTimings | undefined {
  if (entry.biphase === undefined) return undefined;
  return {
    mark: entry.biphase.mark,
    space: entry.biphase.space,
    ...(entry.biphase.firstMark === undefined ? {} : { firstMark: entry.biphase.firstMark }),
    lead: entry.biphase.lead.map((one) => ({ mark: one.mark, us: one.us })),
    setIsMark: entry.biphase.setIsMark,
  };
}

/**
 * The entry's cell table as the encoder's own type, or `undefined` on a family whose bit is a length.
 *
 * A cell table family sends one of four or sixteen whole cell shapes per digit, section 231, so it has
 * none of the five durations and none of the biphase fields. The accessor exists for the same reason
 * `biphaseOf` does: the table's row shape is a published type and the encoder's is not.
 */
export function cellsOf(entry: StatedProtocol): CellTimings | undefined {
  if (entry.cells === undefined) return undefined;
  return {
    lead: [...entry.cells.lead],
    cells: entry.cells.cells.map((one) => [...one]),
    bits: entry.cells.bits,
  };
}

/**
 * The pulses a code of a known family sends for a value of so many bits, or undefined for a family not in
 * `PROTOCOLS`.
 */
export function pulsesOfStatedCode(
  family: string, bits: number, value: bigint, periodNs?: number,
): Pulse[] | undefined {
  const entry = statedProtocol(family, periodNs);
  if (entry === undefined) return undefined;
  return pulsesOfStatedRow(entry, bits, value);
}

/**
 * The frame one row sends for a value, the row given rather than looked up by its family's name.
 *
 * **Split out of `pulsesOfStatedCode` for a row that is not in `PROTOCOLS`**: a rhythm fitted to a learned
 * code, `families/harmony-touch/learned.ts`, is a row of our own and has no name the table could find it by, and
 * checking that fit means rendering it with the same encoder every table row is rendered with. A second
 * dispatch over the four shapes would be a second copy of this one, so the lookup stays in the function
 * above and the rendering lives here, once.
 */
export function pulsesOfStatedRow(entry: StatedProtocol, bits: number, value: bigint): Pulse[] | undefined {
  // **A cell table family is emitted by its own encoder too**, section 231: the bit is which of four or
  // sixteen cell shapes goes out, so neither the five durations nor the biphase half cell applies.
  const c = cellsOf(entry);
  if (c !== undefined) {
    try { return pulsesOfCellFrame(c, bits, value); } catch { return undefined; }
  }
  // **A biphase family is emitted by its own encoder**, section 162: one half cell, a fixed prelude and
  // which half of the cell means a set bit, with none of the five durations below.
  const b = biphaseOf(entry);
  if (b !== undefined) return pulsesOfBiphaseFrame(b, bits, value);
  const base = timingsOf(entry);
  if (base === undefined) return undefined;
  const closing = closingSpace(entry, bits, value);
  const timings: FrameTimings = closing === undefined ? base : { ...base, closing };
  if (timings.carries === 'mark' && timings.closing === undefined) return undefined;
  return pulsesOfFrame(timings, bits, value);
}

/**
 * **One way a record's first frame reads**: the family whose row renders it, and the values it states, in the order a
 * keycode of that family states them. `family` is absent on the frame reader's reading, which reads a bit's length and
 * names no family.
 */
export interface CodeReading {
  readonly family?: string;
  readonly values: readonly bigint[];
}

/**
 * **The number a record's code states, as Logitech's catalogue writes it inside a keycode**, or `undefined` where the
 * code reads as no single number: what a code read off a configuration is held against a catalogue device by.
 *
 * The record's first block is read through its class, `irSentWords`, and then by `codeReadings`. This answers only
 * where every reading agrees on one value; a code stated in several fields, or one two families read as two numbers,
 * has a key and no number, `recordKey`.
 */
export function recordNumber(c: Container, record: number): bigint | undefined {

  const readings = recordReadings(c, record);
  const value = readings[0]?.values.length === 1 ? readings[0].values[0] : undefined;
  const agree = readings.every((one) => one.values.length === 1 && one.values[0] === value);

  return agree ? value : undefined;

}

/**
 * **What a record's code is held against a catalogue command by**, as `readingKey` writes it, or `undefined` where the
 * code reads no way at all: a number as `codeKey` writes one, the fields of a code stated in several as `fieldsKey`
 * writes them, or, where two families read the code as two numbers, both readings. `keycodeKeys` writes a keycode the
 * same way, so a code and a command are the same command exactly where their keys are equal.
 */
export function recordKey(c: Container, record: number): string | undefined {
  return readingKey(recordReadings(c, record));
}

/** A record's first block read every way `codeReadings` reads it, or none where the block does not read. */
function recordReadings(c: Container, record: number): CodeReading[] {

  const first = irHeaderPointers(c, record)[0];
  const words = first === undefined || first === 0 ? undefined : irSentWords(c, record, first);
  const carrier = irCarrier(c, record);

  if (words === undefined) return [];

  return codeReadings(pulsesOfWords(words), carrier?.periodNs);

}

/**
 * **Every way a block's first frame reads**: as a frame whose bit is the length of a flash or a pause,
 * `framesOfPulses`, where it reads exactly one way, and otherwise as every row of the rhythm table at `periodNs`
 * whose own encoder gives the frame back word for word, `rowReading` and `pulseRowReading`. No record stored as a
 * duration block reads both ways, `reference/infrared/frames.md`, so there the order decides nothing; a Harmony 525's
 * class 5 body spelled out is outside that, and 6 of one configuration's records are RC5 biphase codes this reads by
 * the frame reader's misreading, three codes as one number, the same page. Otherwise the order decides only one case: a code its family sends as fields of
 * other widths, which the frame reader reads as one frame through the separator, reads as its fields where a row reads
 * it so, `fieldReadings`. A block whose first frame is one of two it sends reads as both, `blockFrameValues`.
 *
 * `train` is a block's words as pulses, unmerged, since a biphase frame stores each half cell as a word of its own and
 * the encoders write them that way; a leading gap is skipped.
 */
export function codeReadings(train: readonly Pulse[], periodNs: number | undefined): CodeReading[] {

  const frames = framesOfPulses(train);
  const first = frames.length === 1 ? frames[0]! : undefined;

  // A frame the frame reader reads past the first field a row of fields reads is a separator read as a bit.
  if (first !== undefined && periodNs !== undefined) {
    const fielded = fieldReadings(train, periodNs).filter((one) => first.bits > one.widths[0]!);
    if (fielded.length > 0) return fielded.map((one) => ({ family: one.family, values: one.values }));
  }

  if (first !== undefined) return [{ values: blockFrameValues(train, first) }];
  if (periodNs === undefined) return [];

  const frame = firstFrameRegion(train);
  const out: CodeReading[] = [];

  for (const row of PROTOCOLS) {

    const values = row.periodNs !== periodNs
      ? undefined
      : rowReading(row, frame) ?? pulseRowReading(row, train);

    if (values !== undefined) out.push({ family: row.family, values });

  }

  return out;

}

/**
 * **A frame whose bit is a pause's length read by one row of the rhythm table**, where the frame reader reads it no
 * way: its lead in, then each flash and pause whose pause is the row's clear or set length, then the closing flash
 * and a silence or the end. Undefined where the row is not of that kind, or its own encoder, `pulsesOfFrame`, does not
 * give the frame back interval for interval.
 *
 * **Two kinds of code reach it, each measured over the lab's images.** A code whose bits are all one value has one
 * pause length, so the frame reader, which needs two to tell a set bit from a clear one, refuses it for a right
 * reason: `Logitech 24 Bit`'s 24 clear bits, a television's code in Logitech's compiles, and `JerroldO1 16 Bit`'s 16, a
 * set top box's. And a family whose pauses are longer than the gap the frame reader closes a frame on, read whole only
 * here: `Videocrypt 11 Bit Toggle` at 33 kHz and `Short 11 Bit 2` at 44 kHz, pauses of 5282 to 8310 microseconds.
 *
 * **The row's polarity is the reading's**, as on a biphase row: `Logitech 24 Bit` and `Short 11 Bit 2` send a set bit
 * as the shorter pause, so a code of either reads as the number Logitech's catalogue states, where the frame reader,
 * which takes the longer pause for a set bit, reads the complement, `reference/infrared/frames.md`.
 *
 * A row whose frame is sent in sections, or whose cell states its pause before its flash, is not read here; no record
 * the frame reader leaves unread is of either.
 */
function pulseRowReading(row: StatedProtocol, train: readonly Pulse[]): bigint[] | undefined {

  const t = timingsOf(row);

  if (t === undefined || t.carries !== 'space' || t.carriedFirst === true) return undefined;

  // A row whose frame is several fields reads them all or nothing, never its first alone.
  if (FIELD_ROWS.has(row)) return pulseFieldsReading(row, train)?.values;
  if (t.sections !== undefined) return undefined;

  const d = fromFirstMark(mergedIntervals(train));
  const lead = [t.header[0], -t.header[1]].filter((word) => word !== 0).length;

  let bits = 0;
  let value = 0n;

  for (let at = lead; at + 1 < d.length; at += 2) {

    const mark = d[at]!;
    const space = d[at + 1]!;

    if (!mark.mark || space.mark || (space.us !== t.zero && space.us !== t.one)) break;

    value = (value << 1n) | (space.us === t.one ? 1n : 0n);
    bits += 1;

  }

  if (bits < MIN_ROW_BITS) return undefined;

  const rendered = pulsesOfFrame(t, bits, value);
  const closing = d[rendered.length];
  const after = d[rendered.length + 1];

  // The closing flash, then a silence no bit could be, or the end of the block.
  const closed = closing !== undefined && closing.mark && closing.us === t.flat
    && (after === undefined || (!after.mark && after.us > Math.max(t.zero, t.one)));

  return closed && sameIntervals(rendered, d.slice(0, rendered.length)) ? [value] : undefined;

}

/**
 * **A code whose bit is a pause's length and which its family sends in several fields of other widths**, read as its
 * fields by every such row at `periodNs`, each with the widths it read. Logitech's catalogue states such a code as its
 * fields, `(0x0400_1xE24DB)`, which is how `keycodeNumbers` keys it, and none is the command alone:
 *
 * * **two frames of their own widths** with a separator between, `Samsung 16 and 20 Bit`: a frame of 16 bits with its
 *   lead in, a flash and a pause of 4495 microseconds, and a frame of 20 bits with none, the row's block up to its
 *   first gap, `firstFrameItems`;
 * * **one value sent in sections**, `Samsung 38 Bit`: 17 and 21 bits, the last bit of each carried by the pause after
 *   it, a section's pause of 4470 microseconds and the closing silence, so each always set, `pulsesOfSections`.
 *
 * The frame reader, which reads up to a gap, reads either as one frame running through the separator, the separator's
 * pause its one set bit and the set bits read as clear: every code of such a device came out as one number, `100000`
 * at 37 bits. So `codeReadings` takes these readings where the frame reader's frame runs past the first field.
 */
function fieldReadings(
  train: readonly Pulse[],
  periodNs: number,
): { family: string; values: bigint[]; widths: number[] }[] {

  const out: { family: string; values: bigint[]; widths: number[] }[] = [];

  for (const row of FIELD_ROWS) {
    const read = row.periodNs === periodNs ? pulseFieldsReading(row, train) : undefined;
    if (read !== undefined) out.push({ family: row.family, ...read });
  }

  return out;

}

/**
 * One row's reading of a code sent in several fields, `fieldReadings`: each field's value and width, held to the
 * row's own encoder giving the train back interval for interval, `pulsesOfFrame` for sections and `pulsesOfBlock` for
 * frames, the last field closed by the row's flash and then a silence or the end. Undefined where it does not.
 */
function pulseFieldsReading(row: StatedProtocol, train: readonly Pulse[]): { values: bigint[]; widths: number[] } | undefined {

  const t = timingsOf(row);
  if (t === undefined) return undefined;

  const d = fromFirstMark(mergedIntervals(train));
  const lead = [t.header[0], -t.header[1]].filter((word) => word !== 0).length;

  // Cells from `at`, each a flash and one of the row's two pauses, as many as there are.
  const cellsFrom = (at: number): { bits: number; value: bigint; end: number } => {
    let bits = 0;
    let value = 0n;
    let end = at;
    while (end + 1 < d.length && d[end]!.mark && !d[end + 1]!.mark
      && (d[end + 1]!.us === t.zero || d[end + 1]!.us === t.one)) {
      value = (value << 1n) | (d[end + 1]!.us === t.one ? 1n : 0n);
      bits += 1;
      end += 2;
    }
    return { bits, value, end };
  };

  let rendered: Pulse[];
  let fields: { bits: number; value: bigint }[];

  try {

    if (t.sections !== undefined) {

      // Each section's cells but its last, whose set bit the pause after the section's flash carries.
      fields = [];
      let at = lead;
      for (const width of t.sections) {
        const read = cellsFrom(at);
        if (read.bits !== width - 1) return undefined;
        fields.push({ bits: width, value: (read.value << 1n) | 1n });
        at = read.end + 2;
      }
      const whole = fields.reduce((sum, one) => (sum << BigInt(one.bits)) | one.value, 0n);
      rendered = pulsesOfFrame(t, t.sections.reduce((a, b) => a + b, 0), whole);
      // The section's own closing silence is the frame's, so the frame ends there.
      return sameIntervals(rendered, d.slice(0, rendered.length))
        ? { values: fields.map((one) => one.value), widths: fields.map((one) => one.bits) }
        : undefined;

    }

    const items = firstFrameItems(row)!;
    const found = new Map<number, { bits: number; value: bigint }>();
    let at = 0;
    for (const item of items) {
      if ('copy' in item) {
        if (item.copy === 'full') at += lead;
        const read = cellsFrom(at);
        const before = found.get(item.at ?? 0);
        if (read.bits === 0) return undefined;
        if (before !== undefined && (before.bits !== read.bits || before.value !== read.value)) return undefined;
        found.set(item.at ?? 0, { bits: read.bits, value: read.value });
        at = read.end;
        continue;
      }
      for (const word of item.words) {
        const got = d[at];
        if (got === undefined || got.mark !== word > 0 || got.us !== Math.abs(word)) return undefined;
        at += 1;
      }
    }
    if ([...found.keys()].some((index) => index >= found.size)) return undefined;
    fields = [...found.keys()]
      .sort((a, b) => a - b)
      .map((index) => found.get(index)!);
    rendered = pulsesOfBlock({ timings: t }, fields, { items });

  } catch {
    return undefined;
  }

  const closing = d[rendered.length];
  const after = d[rendered.length + 1];
  const closed = closing !== undefined && closing.mark && closing.us === t.flat
    && (after === undefined || (!after.mark && after.us > Math.max(t.zero, t.one)));

  return closed && sameIntervals(rendered, d.slice(0, rendered.length))
    ? { values: fields.map((one) => one.value), widths: fields.map((one) => one.bits) }
    : undefined;

}

/**
 * The rows whose frame is a code's several fields, each a pause's length per bit: a frame sent in sections, or a block
 * whose first frame is copies of two or more fields, `fieldReadings`.
 */
const FIELD_ROWS: ReadonlySet<StatedProtocol> = new Set(PROTOCOLS.filter((row) => {
  const t = timingsOf(row);
  if (t === undefined || t.carries !== 'space' || t.carriedFirst === true) return false;
  if (t.sections !== undefined) return true;
  const items = row.also === undefined ? firstFrameItems(row) : undefined;
  return items !== undefined && items.some((item) => 'copy' in item && (item.at ?? 0) > 0);
}));

/**
 * The fewest bits a row reads a frame whose bit is a pause's length as. The narrowest such family a record holds is
 * `Videocrypt 11 Bit Toggle`'s eleven, and the frame reader's own floor is eight, so a short run of cells that happens
 * to match a row's lengths is not read as a code.
 */
const MIN_ROW_BITS = 8;

/**
 * **The values a block states whose first frame the frame reader reads**: that frame's alone, or, where the block sends
 * a second frame that the first does not determine, the two in the order sent.
 *
 * **Why the second frame can be the command.** Logitech's Pioneer families send a code as two frames of 32 bits: a
 * first that many commands of one device share and a second that differs per command, `Pioneer 32 Bit Dual` as the
 * pair alternating and `Pioneer 32 Bit 2` as the first once and the second after it, each written in its rhythm table
 * row's tail. Read by its first frame alone every such command keys as the shared one: on Logitech's compile of a
 * Pioneer DVD player, 40 codes keyed as one number. So the frames are read segment by segment, each at the first
 * frame's width and with the same half of a pair carrying the bit, and a block holding exactly two such frames reads as
 * both.
 *
 * **However many times the second frame goes.** `Pioneer 32 Bit 2` and `Roku 32 Bit 1` state the same shape in
 * Logitech's definitions, the first frame as the start and the second as the repeat, so a press at a count of 1 sends
 * each once and one at 3 sends the second three times, and both are the one code. Logitech's compiles of a Roku for the
 * Harmony 700 send its codes so, each frame once, where a build at the catalogue device's count of 3 sends the second
 * three times; keyed by the first frame where the second went once, the two keyed apart while sending the same two
 * frames. A block that sends each frame once kept the first frame's reading alone until then, on the reading that a
 * pair which does not repeat does not show itself to be one command; the definitions say it is one.
 *
 * **Two blocks keep the first frame's reading alone**, each measured over the lab's images:
 *
 * * a block whose second frame is the first with its low bits inverted, the Sharp families' copy, which states nothing
 *   the first does not, and whose keycode Logitech writes as the pair whose first number is the command,
 *   `keycodeNumbers`;
 * * a block of more than two distinct frames, which nothing here shows to be one command: the only such code in the
 *   lab's images sends four frames of `Logitech 24 Bit` in turn.
 */
function blockFrameValues(train: readonly Pulse[], first: IrFrame): bigint[] {

  const sent: bigint[] = [];

  for (const segment of frameSegments(mergedIntervals(train), false)) {

    const frame = framesOfPulses(segment, 1, segmentGapUs(segment))
      .find((one) => one.carries === first.carries && one.bits === first.bits);

    if (frame !== undefined) sent.push(frame.value);

  }

  const distinct = [...new Set(sent)];
  const [one, two] = distinct;

  if (distinct.length !== 2 || one !== first.value || two === undefined) return [first.value];

  // The second frame is the first with its low bits inverted where the two differ in a run of ones from bit 0.
  const differ = one ^ two;
  if ((differ & (differ + 1n)) === 0n) return [first.value];

  return [one, two];

}

/**
 * **The key the readings of one code are held against a catalogue command by**, or `undefined` where there are none.
 *
 * Where every reading agrees, the key is the values: one as `codeKey` writes it, several as `fieldsKey` writes them,
 * which is how `keycodeNumbers` writes a keycode. **Where two families read the code as two numbers, the key is both
 * readings**, each as `family:number`, in the order of the families' names and joined by `|`. That is
 * `Magnavox 13 Bit` and `Philips 13 Bit`, which share their half cell, their lead in and their carrier and differ only
 * in which half of a cell is a set bit, so a code of either reads under both at complementary numbers, and nothing in
 * the record says which: the two families' rows hold the same gap after the frame too. Which one it is, is said by a
 * catalogue command's family, and `keycodeKeys` writes a keycode of either family with the same key, so a device of
 * either family chosen for the code holds it under its own number.
 */
export function readingKey(readings: readonly CodeReading[]): string | undefined {

  const keyOf = (one: CodeReading): string => fieldsKey(one.values.map((value) => value.toString(16)));
  const keys = new Set(readings.map(keyOf));

  if (keys.size === 0) return undefined;
  if (keys.size === 1) return [...keys][0];

  const both = new Set(readings.map((one) => `${one.family ?? ''}:${keyOf(one)}`));

  return [...both].sort().join('|');

}

/**
 * **The number a biphase frame states, read back through the rhythm table's own encoders**: the one value at which the
 * rows of the record's carrier render the frame word for word, or `undefined` where none does, where a row reads it in
 * several fields, or where two rows read it as two different numbers. The rhythm table's half of `codeReadings`, for a
 * caller holding a train and no record.
 */
export function biphaseNumber(train: readonly Pulse[], periodNs: number): bigint | undefined {

  const frame = firstFrameRegion(train);
  const values = new Set<bigint>();

  for (const row of PROTOCOLS) {

    const read = row.periodNs === periodNs ? rowReading(row, frame) : undefined;

    if (read === undefined) continue;
    if (read.length !== 1) return undefined;

    values.add(read[0]!);

  }

  return values.size === 1 ? [...values][0] : undefined;

}

/**
 * **A keycode as the keys a code read off a configuration is held against it by**: its numbers as `keycodeNumbers`
 * writes them, and, for a code of a family whose rhythm another family shares at the other polarity, the key
 * `readingKey` gives the code as a record stores it. That second key is found by the same route a record's is: the
 * code is rendered by each of its family's rows and the rendering read back by `codeReadings`, so it is the record's
 * key exactly where the record is this code.
 *
 * **A code sent as two frames keys as both, and as nothing else**: the block its family's row sends, `blockOfStatedCode`,
 * read back by `codeReadings`, where it reads as two frames, `blockFrameValues`. Its numbers alone would key it by the
 * first frame, which many commands of a Pioneer device share, so they are left out. Where no row of its family sends
 * a block, as `Roku 32 Bit 1`'s does not, a keycode stating two frames the frame reader reads keys as both besides its
 * numbers, `keycodeFrameKey`, the key its record reads as.
 */
export function keycodeKeys(keycode: string): string[] {

  const out = new Set(keycodeNumbers(keycode));

  // A code written out as copies of itself is rendered once: its record stores it once.
  const read = statedCode(keycodeOfOneCopy(keycode));

  if (read === undefined) return [...out];

  const twoFrames = twoFrameKey(read);
  if (twoFrames !== undefined) return [twoFrames];

  // Only for a code the frame reader reads: a biphase code is read through its family's row, by its first frame.
  const pair = keycodeFrameKey(keycode);
  if (pair !== undefined && keycodeReadingKinds(keycode)?.has(FRAME_READING) === true) out.add(pair);

  for (const row of PROTOCOLS) {

    const frame = row.family === read.family ? firstFrameOfRow(row, read.frames) : undefined;
    const key = frame === undefined ? undefined : readingKey(codeReadings(frame, row.periodNs));

    if (key !== undefined && key.includes('|')) out.add(key);

  }

  return [...out];

}

/**
 * The key of a code its family's rows send as two frames, the block each row sends read back by `codeReadings`, or
 * `undefined` where no row's block reads that way.
 */
function twoFrameKey(read: StatedCode): string | undefined {

  for (const row of PROTOCOLS) {

    const block = row.family === read.family ? blockOfStatedCode(read, row.periodNs) : undefined;
    const readings = block === undefined ? [] : codeReadings(block, row.periodNs);
    const only = readings.length === 1 ? readings[0]! : undefined;

    if (only !== undefined && only.family === undefined && only.values.length === 2) return readingKey(readings);

  }

  return undefined;

}

/** The kind `readingKinds` gives a reading by the frame reader, which names no family. */
export const FRAME_READING = 'frame';

/**
 * **What kinds of code a set of readings is**, `codeReadings`: each reading's family, and `FRAME_READING` for the frame
 * reader's, whose bit is the length of a flash or a pause and which names none.
 */
export function readingKinds(readings: readonly CodeReading[]): Set<string> {
  return new Set(readings.map((one) => one.family ?? FRAME_READING));
}

/**
 * **What kinds of code a keycode states**, read as a code read off a configuration is: the code rendered by each row of
 * its family, a biphase or long toggle row through the rendering `keycodeKeys` reads back and any other through the
 * row's own encoder, `pulsesOfStatedRow`, a row whose frame is several fields whole, `fieldsOfRow`, and each rendering
 * read by `codeReadings`, `readingKinds`. A keycode of a
 * biphase family whose rhythm another shares at the other polarity is both families, as its record reads; one of a
 * family whose bit is a flash's or a pause's length is `FRAME_READING`. Undefined where the keycode does not read or no
 * rendering reads, which says nothing either way.
 *
 * **What it is for**: a number is not a code. A family's number is a count of bits, so two families can spell one
 * number with nothing else alike, a code whose bit is a pause's length and a biphase one, and only the kind tells them
 * apart, `sameKind`.
 */
export function keycodeReadingKinds(keycode: string): ReadonlySet<string> | undefined {

  const read = statedCode(keycode);
  if (read === undefined) return undefined;

  const kinds = new Set<string>();
  const first = read.frames[0];

  for (const row of PROTOCOLS) {

    if (row.family !== read.family) continue;

    let frame: Pulse[] | undefined;
    try {
      if (FIELD_ROWS.has(row)) frame = fieldsOfRow(row, read);
      else if (row.longToggle !== undefined || biphaseOf(row) !== undefined) frame = firstFrameOfRow(row, read.frames);
      else frame = first === undefined ? undefined : pulsesOfStatedRow(row, first.bits, first.value);
    } catch {
      frame = undefined;
    }
    if (frame === undefined || frame.length === 0) continue;

    for (const kind of readingKinds(codeReadings(frame, row.periodNs))) kinds.add(kind);

  }

  return kinds.size === 0 ? undefined : kinds;

}

/**
 * A code of a row whose frame is several fields, `FIELD_ROWS`, as the row sends it: a frame in sections whole, its
 * fields joined most significant first, and a block of field copies as `blockOfStatedCode` renders it. A single field's
 * rendering is the wrong train for such a row, since the reader holds the separators and the closing to the row.
 */
function fieldsOfRow(row: StatedProtocol, read: StatedCode): Pulse[] | undefined {

  const t = timingsOf(row);
  const sections = t?.sections;

  if (t === undefined) return undefined;
  if (sections === undefined) return blockOfStatedCode(read, row.periodNs, 'once');
  if (read.frames.length !== sections.length) return undefined;

  const whole = read.frames.reduce((sum, one, at) => (sum << BigInt(sections[at]!)) | one.value, 0n);

  return pulsesOfFrame(t, sections.reduce((a, b) => a + b, 0), whole);

}

/**
 * **How far apart two carriers may be and still be read by one receiver**, a share of the higher frequency: 5%. A
 * receiver's filter is tuned to one carrier and passes a band around it, so the catalogue's 36.4 kHz against a
 * remote's 38 kHz, 4.4% apart, is one code, and 56 kHz against 38 kHz is not. The takeover census holds every code it
 * counts received alike to this, `RECEIVER_TOLERANCE` in `bin/takeoverbehaviour.ts`.
 */
export const CARRIER_TOLERANCE = 0.05;

/** Whether two carriers, as periods in nanoseconds, are within `CARRIER_TOLERANCE` of each other. */
export function nearCarrier(one: number, two: number): boolean {
  return Math.abs(one - two) <= CARRIER_TOLERANCE * Math.max(one, two);
}

/**
 * **The carriers a keycode is sent at**, as periods in nanoseconds: each row of its family's, `PROTOCOLS`. Undefined
 * where the keycode does not read or its family has no row, which says nothing either way.
 */
export function keycodeCarriers(keycode: string): ReadonlySet<number> | undefined {
  const read = statedCode(keycode);
  if (read === undefined) return undefined;

  const carriers = new Set(PROTOCOLS.filter((row) => row.family === read.family).map((row) => row.periodNs));

  return carriers.size === 0 ? undefined : carriers;
}

/**
 * **Whether two codes may be one code by their kinds**, `readingKinds` and `keycodeReadingKinds`: false only where both
 * are known and share none, a code read as a frame against a keycode of a biphase family among them; true where either
 * is not known, since the kinds then say nothing.
 */
export function sameKind(one: ReadonlySet<string> | undefined, two: ReadonlySet<string> | undefined): boolean {
  if (one === undefined || two === undefined || one.size === 0 || two.size === 0) return true;
  return [...one].some((kind) => two.has(kind));
}

/**
 * **The values at which one row's own encoder renders `frame` word for word**, in the order its keycodes state them,
 * or `undefined` where it does not. Three kinds of row read this way, each through its own encoder:
 *
 * * **A biphase row**, the bit being which half of a cell the carrier is on. The row's lead in has to be the frame's,
 *   word for word; each later pair of words is a cell of the row's two half cells, the polarity the row's
 *   `setIsMark`, so the width is what the frame has room for and no reading of the half cells is needed first.
 *   `Microsoft 36 Bit`'s lead in mark is nine half cells long, which `biphaseFrames` does not take as a half cell
 *   train at all.
 * * **A biphase row whose code is several copies**, as its block states them up to the first gap: `Philips RC5Ex`
 *   sends a lead in and seven cells, a silence of 3515 microseconds and twelve cells of another rhythm, and
 *   `Philips 16 Bit LongToggle` three regions in three rhythms. Each copy is read as above from where the last item
 *   ended, a literal word has to be the frame's, and the copies' values are the code's fields in the order the block
 *   names them.
 * * **The long toggle row**, `Philips Hurd 16 Bit LongToggle`: a leader, head cells, one double width toggle cell and
 *   data cells, at the widths the row states, a set bit the cell whose first half is silence. This is the RC-6 shaped
 *   frame whose trailer cell is twice the width of the rest.
 *
 * **Rendering back is what makes it a reading and not a guess**: the values found are handed to the row's encoder,
 * `pulsesOfBiphaseFrame`, `pulsesOfBlock` or `pulsesOfLongToggle`, the ones a build of the code goes through, and the
 * rendering cut at its first gap has to be the frame interval for interval. A row whose lead in, half cell or
 * separator is not the record's renders something else.
 */
function rowReading(row: StatedProtocol, frame: readonly Pulse[]): bigint[] | undefined {

  if (row.longToggle !== undefined) return longToggleReading(row.longToggle, frame);

  const outer = biphaseOf(row);

  if (outer === undefined || frame.length === 0) return undefined;

  const items = firstFrameItems(row);

  if (items === undefined) {
    const read = cellsAt(frame, 0, outer);
    if (read === undefined || read.end !== frame.length) return undefined;
    return sameIntervals(pulsesOfBiphaseFrame(outer, read.bits, read.value), frame) ? [read.value] : undefined;
  }

  const shapes = [outer, ...(row.also ?? []).map((one) => one.biphase)];
  const found = new Map<number, { bits: number; value: bigint }>();
  let at = 0;

  for (const item of items) {

    if ('copy' in item) {

      const shape = shapes[item.shape ?? 0];
      const read = shape === undefined || item.copy !== 'full' ? undefined : cellsAt(frame, at, shape);
      const before = found.get(item.at ?? 0);

      if (read === undefined) return undefined;
      if (before !== undefined && (before.bits !== read.bits || before.value !== read.value)) return undefined;

      found.set(item.at ?? 0, { bits: read.bits, value: read.value });
      at = read.end;
      continue;

    }

    for (const word of item.words) {
      const got = frame[at];
      if (got === undefined || got.mark !== word > 0 || got.us !== Math.abs(word)) return undefined;
      at += 1;
    }

  }

  const fields = [...found.keys()]
    .sort((a, b) => a - b)
    .map((index) => found.get(index)!);

  // The copies carry the code's fields 0, 1 and on, each at least once.
  if (at !== frame.length || [...found.keys()].some((index) => index >= found.size)) return undefined;

  const shape = {
    biphase: outer,
    ...(row.also === undefined ? {} : { also: row.also }),
  };

  let rendered: Pulse[];

  try {
    rendered = pulsesOfBlock(shape, fields, { items });
  } catch {
    return undefined;
  }

  return sameIntervals(rendered, frame) ? fields.map((one) => one.value) : undefined;

}

/**
 * The items of a biphase row's block that make its first frame, up to the words that hold its first gap, or `undefined`
 * where the frame is one copy of the row's own rhythm and nothing else, or where the block holds anything but copies of
 * a biphase rhythm and literal words before that gap. The press a compile stores comes first, `tail`, then the first
 * transmission a stated row writes, `opening`, then the held block.
 */
function firstFrameItems(row: StatedProtocol): readonly FrameItem[] | undefined {

  const block = row.tail ?? row.opening ?? row.held;

  if (block === undefined) return undefined;

  const items: FrameItem[] = [];

  for (const item of block.items) {
    if ('pad' in item) return undefined;
    if ('words' in item && item.words.some((word) => Math.abs(word) > GAP_US)) break;
    if ('copy' in item && item.shape !== undefined && row.also?.[item.shape - 1]?.biphase === undefined) {
      return undefined;
    }
    items.push('copy' in item ? item : { words: item.words });
  }

  const single = items.length === 1 && 'copy' in items[0]! && (items[0].at ?? 0) === 0 && (items[0].shape ?? 0) === 0;

  return items.length === 0 || single ? undefined : items;

}

/** One item of a first frame: a copy of one of the row's rhythms carrying one of the code's fields, or literal words. */
type FrameItem =
  | { readonly copy: 'full' | 'bare'; readonly at?: number; readonly shape?: number }
  | { readonly words: readonly number[] };

/**
 * One biphase copy read from `at`: the lead in word for word, then each pair of words a cell of the shape's two half
 * cells for as long as they are, the bit turned the shape's way up. Undefined where the lead in is not there or no
 * cell follows it.
 */
function cellsAt(
  frame: readonly Pulse[],
  at: number,
  shape: BiphaseTimings,
): { bits: number; value: bigint; end: number } | undefined {

  for (const [offset, one] of shape.lead.entries()) {
    const got = frame[at + offset];
    if (got === undefined || got.mark !== one.mark || got.us !== one.us) return undefined;
  }

  const half = (one: Pulse, first: boolean): boolean => one.mark
    ? one.us === shape.mark || (first && one.us === shape.firstMark)
    : one.us === shape.space;

  let end = at + shape.lead.length;
  let bits = 0;
  let value = 0n;

  while (end + 1 < frame.length) {
    const a = frame[end]!;
    const b = frame[end + 1]!;
    // A shape's own opening mark is its copy's first interval, as the encoder writes it.
    if (a.mark === b.mark || !half(a, end === at) || !half(b, false)) break;
    value = (value << 1n) | (a.mark === shape.setIsMark ? 1n : 0n);
    bits += 1;
    end += 2;
  }

  return bits === 0 ? undefined : { bits, value, end };

}

/**
 * The long toggle row's three fields read off `frame`, head, toggle and data at the widths the row states, held to
 * `pulsesOfLongToggle` giving the frame back up to its first gap.
 */
function longToggleReading(t: LongToggleTimings, frame: readonly Pulse[]): bigint[] | undefined {

  if (frame.length !== 2 + 2 * t.head.bits + 2 + 2 * t.data.bits) return undefined;

  // A set bit is the cell whose first half is silence, in all three regions.
  const field = (from: number, bits: number): bigint => {
    let value = 0n;
    for (let i = 0; i < bits; i += 1) value = (value << 1n) | (frame[from + 2 * i]!.mark ? 0n : 1n);
    return value;
  };
  const values = [
    field(2, t.head.bits),
    field(2 + 2 * t.head.bits, 1),
    field(4 + 2 * t.head.bits, t.data.bits),
  ];

  return sameIntervals(firstFrameRegion(pulsesOfLongToggle(t, values)), frame) ? values : undefined;

}

/**
 * A code's first frame as a row renders it, its fields given as a keycode states them, or `undefined` where the row is
 * not a biphase or long toggle row or does not render the fields. What `keycodeKeys` reads back.
 */
function firstFrameOfRow(row: StatedProtocol, fields: readonly StatedFrame[]): Pulse[] | undefined {

  try {

    if (row.longToggle !== undefined) {
      return firstFrameRegion(pulsesOfLongToggle(row.longToggle, fields.map((one) => one.value)));
    }

    const outer = biphaseOf(row);

    if (outer === undefined || fields.length === 0) return undefined;

    const items = firstFrameItems(row);

    if (items === undefined) {
      return fields.length === 1 ? pulsesOfBiphaseFrame(outer, fields[0]!.bits, fields[0]!.value) : undefined;
    }

    const shape = {
      biphase: outer,
      ...(row.also === undefined ? {} : { also: row.also }),
    };

    return pulsesOfBlock(shape, fields, { items });

  } catch {
    return undefined;
  }

}

/** Whether two trains are the same intervals, each of the same kind and length. */
function sameIntervals(a: readonly Pulse[], b: readonly Pulse[]): boolean {
  return a.length === b.length && a.every((one, at) => one.mark === b[at]!.mark && one.us === b[at]!.us);
}

/**
 * The intervals of a block's first frame, as every reading here takes them: from the first interval after a leading
 * gap up to the first gap, or the zero word that closes a block, or the end.
 */
function firstFrameRegion(train: readonly Pulse[]): Pulse[] {

  const out: Pulse[] = [];

  for (const one of train) {
    if (one.us <= 1) break;
    if (one.us > GAP_US) {
      if (out.length === 0) continue;
      break;
    }
    out.push(one);
  }

  return out;

}

/**
 * Which segment of its family's definition a stated item names: a frame by its position digit, a word by
 * itself. The one place the mapping lives, since `archive.ts` resolves a code's cycles with it and
 * `longPressFramesOfStatedCode` resolves its lengths, and the two must name the same segments.
 */
export function segmentIdOf(item: StatedItem): string {
  return item.kind === 'frame' ? String(item.frame.index) : item.word;
}

/**
 * A stated code's segments as their stated lengths, `[microseconds, closes a frame]`, its first slot and
 * its second, or undefined where the family has no stated lengths, a slot names a segment it does not
 * hold, or the second slot closes no frame. The one walk `longPressFramesOfStatedCode` and
 * `longPressBlockOfStatedCode` share, so the count and the block cannot disagree about where a frame ends.
 */
function segmentWalkOf(read: StatedCode):
  { start: readonly (readonly [number, boolean])[]; repeat: readonly (readonly [number, boolean])[] } | undefined {
  const table = SEGMENT_LENGTHS[read.family];
  if (table === undefined) return undefined;
  const lengths = (items: readonly StatedItem[]) => items.map((one) => table[segmentIdOf(one)]);
  const start = lengths(read.groups[0] ?? []);
  const repeat = lengths(read.groups[1] ?? []);
  if ([...start, ...repeat].some((one) => one === undefined)) return undefined;
  if (!repeat.some((one) => one![1])) return undefined;
  return { start: start as (readonly [number, boolean])[], repeat: repeat as (readonly [number, boolean])[] };
}

/**
 * How many frames Logitech's compiler puts in a power step held for `holdMs`, section 308.
 *
 * **The frames that start inside the hold, each timed at the length the definition states**: the code's
 * first slot, then its second for as long as it takes, a segment that does not close a frame joining the
 * frame after it. `SEGMENT_LENGTHS` holds the lengths and `statedSegmentLengths` in `archive.ts` says
 * how they are read. It reproduces all 27 held records of the six compiles sections 306 to 308 read,
 * ten families, arch 14 (Harmony 650 and 700) only.
 *
 * Undefined where the family has no stated lengths, a slot names a segment it does not hold, or the
 * second slot closes no frame, which would never end. **Nothing here applies a floor**: whether a hold
 * shorter than an ordinary press sends fewer frames than the press is unmeasured, so a caller composing
 * one has to decide, and `longPressBlockOfStatedCode` refuses.
 */
export function longPressFramesOfStatedCode(code: string | StatedCode, holdMs: number): number | undefined {
  const read = typeof code === 'string' ? statedCode(code) : code;
  if (read === undefined || !(holdMs > 0)) return undefined;
  const walk = segmentWalkOf(read);
  if (walk === undefined) return undefined;
  const { start, repeat } = walk;
  const hold = holdMs * 1000;
  let at = 0;
  let pending = 0;
  let frames = 0;
  for (let i = 0; ; i += 1) {
    const [us, closes] = (i < start.length ? start[i] : repeat[(i - start.length) % repeat.length])!;
    // A frame starts where the first of its segments does, a lead in included, and only a frame that
    // starts inside the hold is sent.
    if (pending === 0 && at >= hold) return frames;
    pending += us;
    if (closes) {
      frames += 1;
      at += pending;
      pending = 0;
    }
  }
}

/**
 * The whole first block a stated code sends: the frame in its copies, the gaps, the closing.
 *
 * **This is what a record actually stores**, and `pulsesOfStatedCode` deliberately stops short of it,
 * section 152: nothing after the frame follows from the bits. What fills the gap is section 171's per
 * family measurement, three ways. A family whose shape already carries the whole record (the
 * sectioned, long toggle and quaternary ones) is emitted by that shape. A family with a measured
 * `tail` is the frame plus its copies, literal words and pads, `pulsesOfBlock`. And a family with
 * neither is `undefined` rather than a guess, because a tail can hold a second command, section 152,
 * and replaying one record's tail for another value would send it.
 *
 * Takes the catalogue's own string (or its parse), not a bare number, because the whole record shapes
 * need every stated value and a single `(bits, value)` cannot carry them.
 */
export function blockOfStatedCode(
  code: string | StatedCode, periodNs?: number, which: 'once' | 'held' = 'once',
): Pulse[] | undefined {
  const read = typeof code === 'string' ? statedCode(code) : code;
  if (read === undefined) return undefined;
  const entry = statedProtocol(read.family, periodNs);
  if (entry === undefined) return undefined;
  const values = read.frames.map((one) => one.value);
  // The whole record shapes carry the once block in the shape itself; what their records' second
  // pointers hold has not been measured, so asking for the held block refuses rather than
  // repeating the press on a guess.
  if (which === 'held'
    && (entry.quad !== undefined || entry.longToggle !== undefined || entry.sections !== undefined)) {
    return undefined;
  }
  if (entry.quad !== undefined) {
    if (values.length !== entry.quad.digits.length) return undefined;
    try { return pulsesOfQuad(entry.quad, values); } catch { return undefined; }
  }
  if (entry.longToggle !== undefined) {
    if (values.length !== 3) return undefined;
    try { return pulsesOfLongToggle(entry.longToggle, values as [bigint, bigint, bigint]); }
    catch { return undefined; }
  }
  if (entry.sections !== undefined) {
    // One frame sent in sections, section 166: the value is the concatenation of the stated section
    // values, most significant section first, and the emitted train is already the whole block.
    if (values.length !== entry.sections.length) return undefined;
    const t = timingsOf(entry);
    if (t === undefined) return undefined;
    const bits = entry.sections.reduce((a, one) => a + one, 0);
    const value = entry.sections.reduce((acc, width, at) => (acc << BigInt(width)) | values[at]!, 0n);
    try { return pulsesOfFrame(t, bits, value); } catch { return undefined; }
  }
  // The held block is the record's second pointer, what repeats while the key is down, section
  // 127; the once block is the press. A family whose records never showed the asked for one is a
  // refusal. **A stated row with no count has `held` and no press**, so asked for
  // `held` this answers where asked for `once` it refuses: a builder that asks for the press first,
  // as `shared/infrared.ts` does, refuses such a family before its held block is reached.
  const block = which === 'held' ? entry.held : entry.tail;
  if (block === undefined) return undefined;
  const t = timingsOf(entry);
  const b = biphaseOf(entry);
  const c = cellsOf(entry);
  if (t === undefined && b === undefined && c === undefined) return undefined;
  // `exactOptionalPropertyTypes`, so a field is present or it is not there at all.
  const shape = {
    ...(t === undefined ? {} : { timings: t }),
    ...(b === undefined ? {} : { biphase: b }),
    ...(c === undefined ? {} : { cells: c }),
    // **The other rhythms this family sends**, section 232, for a block whose copies are not all one
    // shape. Absent on every row but the four whose repetition mixes cell widths.
    ...(entry.also === undefined ? {} : { also: entry.also }),
  };
  // Every stated frame goes in, because a tail item may name the code's second one, section 171
  // stage two; a tail asking for a frame the code does not state is a refusal inside the encoder.
  try { return pulsesOfBlock(shape, read.frames, block); }
  catch { return undefined; }
}

/** A space longer than this ends a frame, the same boundary `statedSegmentLengths` closes a frame on. */
const HELD_FRAME_GAP_US = 10000;

/**
 * The long press version of a power code, the block of a power step the catalogue holds for `holdMs`,
 * which the remote sends whole on one tap: as many frames as Logitech's compiler puts
 * in it, `longPressFramesOfStatedCode`, laid out the way its held records are, section 309.
 *
 * **What their records hold**, read off all 27 held records of sections 306 to 308: one block and no
 * held or tail pointer, no lead in silence, and the ordinary press's frames, the ones carrying the code's
 * first slot once and the second slot's cycled to the count, each followed by the gap the press gives
 * it. The press's last gap carries the microsecond every block ends in, so that frame's gap between
 * frames is one microsecond shorter, and the held block's last gap gets the microsecond back.
 * `compiledBlockWords` then spells it as it spells every block.
 *
 * Built out of the press block rather than out of the frames afresh, because the press already carries
 * every per family choice: a lead in that only the first frame sends, a code whose first slot is another
 * frame, literal tail words. **It assumes the press's frames are the code's walk in order**, the first
 * slot's frames and then the second slot's, and checks only that there are enough of them: a family
 * whose press repeated its first slot would cycle the wrong frame.
 *
 * Undefined, rather than a guess, where the count is; where the table has no press block for the family;
 * where the code's second slot ends in a segment that closes no frame; where the press holds fewer frames
 * than the first slot's plus one cycle of the second's; and where the hold would send fewer frames than
 * an ordinary press, since whether a hold that short sends less than a press is unmeasured. Measured on
 * arch 14 (Harmony 650 and 700) only.
 *
 * `given` is the press derived at the device's count, `ComposeCommand.blocks`, for a family the table
 * holds no block for and for one whose block is at another device's count, sections 348 and 350, and it
 * wins over the table's press where given. No held power record of such a family has been compared with a
 * compile, so that path rests on the press being right and the cutting being the family independent
 * rule section 309 measured.
 *
 * **`counted` says whose hold it is.** `'stated'`, the default, is Logitech's count, the frames that start inside the
 * hold at the lengths the definition states, `longPressFramesOfStatedCode`, which is what their compiles hold for a
 * catalogue power step. `'played'` is a person's hold, R89: the frames counted at the length they are played, each
 * frame of the press with the gap the press gives it, as many as it takes for the block to last the hold from its
 * first frame, so the hold stated is the least the remote sends and never more than one frame over it. The two
 * differ wherever a definition states a frame longer than the code plays it: a Panasonic plasma's mute plays a frame
 * every 131135 microseconds where its definition states 143315, so a second counted as stated is seven frames and
 * 917946 microseconds, and counted as played eight and 1049081. Every other rule above holds for both.
 */
export function longPressBlockOfStatedCode(
  code: string | StatedCode,
  holdMs: number,
  periodNs?: number,
  given?: readonly Pulse[],
  counted: 'stated' | 'played' = 'stated',
): Pulse[] | undefined {
  const read = typeof code === 'string' ? statedCode(code) : code;
  if (read === undefined) return undefined;
  const stated = longPressFramesOfStatedCode(read, holdMs);
  const walk = segmentWalkOf(read);
  // The caller's press where it gives one, else the table's: a family whose definition states no repeat
  // count has its press derived at the device's count, sections 348 and 350, and the hold is cut from that.
  const press = given === undefined ? blockOfStatedCode(read, periodNs, 'once') : [...given];
  if (stated === undefined || walk === undefined || press === undefined) return undefined;
  // How many frames carry part of the first slot, a segment that closes none joining the frame after it,
  // and how many the second slot's cycle is.
  const startCloses = walk.start.filter((one) => one[1]).length;
  const pendingStart = walk.start.length > 0 && !walk.start.at(-1)![1];
  const once = startCloses + (pendingStart ? 1 : 0);
  const cycle = walk.repeat.filter((one) => one[1]).length;
  if (walk.repeat.length > 0 && !walk.repeat.at(-1)![1]) return undefined;
  // The press cut into frames, each with the gap after it as one space: a literal tail spells a long gap
  // as several words, and a zero word is no interval at all.
  const frames: Pulse[][] = [];
  let current: Pulse[] = [];
  let inGap = false;
  for (const pulse of press) {
    if (pulse.us === 0) continue;
    if (inGap && pulse.mark) {
      frames.push(current);
      current = [];
      inGap = false;
    }
    if (inGap) {
      const last = current.at(-1)!;
      current[current.length - 1] = { mark: false, us: last.us + pulse.us };
      continue;
    }
    current.push({ ...pulse });
    if (!pulse.mark && pulse.us > HELD_FRAME_GAP_US) inGap = true;
  }
  if (current.length > 0) frames.push(current);
  // The press's own last gap carries the microsecond its spelling ends in, so the gap between frames is
  // one shorter, which is what every held record's middle gaps are.
  const tail = frames.at(-1)?.at(-1);
  if (tail === undefined || tail.mark) return undefined;
  frames[frames.length - 1]![frames.at(-1)!.length - 1] = { mark: false, us: tail.us - 1 };
  if (frames.length < once + cycle) return undefined;
  const frameAt = (i: number): Pulse[] => (i < once ? frames[i]! : frames[once + ((i - once) % cycle)]!);
  const count = counted === 'stated' ? stated : playedFrames(frameAt, holdMs * 1000);
  if (count < frames.length) return undefined;
  const out: Pulse[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push(...frameAt(i).map((one) => ({ ...one })));
  }
  const last = out.at(-1)!;
  out[out.length - 1] = { mark: false, us: last.us + 1 };
  return out;
}

/**
 * **How many frames a hold of `holdUs` takes counted at the length they are played**, `frameAt` giving each frame in
 * the order the block sends it with the gap after it: the fewest whose lengths, with the one microsecond every block
 * ends in, reach the hold. So the block lasts the hold at least, and less than one frame more.
 */
function playedFrames(frameAt: (i: number) => readonly Pulse[], holdUs: number): number {

  let lasts = 1;
  let count = 0;
  while (lasts < holdUs) {
    lasts += frameAt(count).reduce((sum, one) => sum + one.us, 0);
    count += 1;
  }

  return count;

}
