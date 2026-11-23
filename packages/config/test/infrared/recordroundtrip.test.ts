/**
 * **A stored code read into pulses and written again gives the same stored code**: a record's carrier and pointers
 * read with `irCarrier` and `irHeaderPointers` and written with `irBuildRecord`, and each block it names read as
 * durations with `irBlockWords` and `pulsesOfWords` and written with `irBuildBlock`, in `src/infrared/ir.ts` and
 * `src/infrared/irda.ts`. What a takeover leans on to keep a code no chosen device holds as the remote had it, decision
 * 51, requirement R83: a code kept only where reading it and writing it again gives the bytes back, and said where it
 * does not.
 *
 * **What a class 1 record is.** An infrared command is a lamp blinking in a rhythm; a class 1 record stores the rhythm
 * as durations, bit 15 of each word saying whether the lamp is lit, under a header of the carrier, the record's own
 * start and one or two groups of three block pointers, the first block played once, the second while the key is held,
 * the third at the end, `reference/config-format/infrared-records.md`. The header is the carrier and placement, so
 * written again from the carrier and the pointers it is the same bytes where the byte at `+0x00` is zero and the on
 * time is half the period, which holds on every class 1 record measured.
 *
 * **The durations have to be kept as stored, word by word.** A record's words hold two durations of one kind side by
 * side where the generator wrote them so: a biphase code's two half cells of one kind (RC-5 and RC-6 shaped codes, the
 * `Kreatel IP 22 Bit` box), a bit's space next to the gap after the frame, and a long silence of a lead in next to the
 * one before it. The lamp does the same either way, so a reader of the rhythm joins them, `mergedIntervals`; but
 * joined and spelt again as the generator spells a block, `compiledBlockWords`, they come back as one word where the
 * record held two. So a code kept to be written again keeps its durations as the words state them, and the joined
 * form is this test's control: on the compiles where any record holds such a pair, it fails exactly there. **A
 * document states a run as one flat list of microseconds, a flash and a pause in turn**, `RecipeLearnedCode`, and two
 * of one kind side by side with a 0 between them, so the pair survives the document too: the last test holds that on
 * every such record of one compile, each run read back through `pulsesOfRun` giving the block's bytes.
 *
 * **Class 5 is not a duration stream.** A Harmony 525, 515 or 555 record's pointers name bodies of indices into a
 * shared table of pulse blocks, so its blocks read as durations are not its code, and the writer writes class 1 only.
 * Its code spelt out, `irSentWords`, is a rhythm a class 1 record could send, never the same stored bytes; none of the
 * three is a model of the first release.
 *
 * **Measured outside the suite**, since the lab moves, by `bin/infraredcensus.ts`, `make infrared-census`, over the
 * lab's registered image table, `IMAGES` in `packages/lab`, every image present whose payload parses as a container
 * and holds an infrared table, each container once by the SHA-256 of its payload. On 23 November 2026 that was 166
 * containers and 68844 records: every one of the 67226 class 1 records comes back word by word, by the takeover's own
 * judgement, `keptCode`; the other 1618 are every record of the Harmony 525, 515 and 555, class 5. Joined and spelt
 * again, 6635 of the 67226 come back in other words, each holding two durations of one kind side by side as above,
 * on the Harmony One, the 600, 650 and 700, the 300 and 350 and the 880, 885 and 785; none of the 890 and 895's. Of
 * the 67226, a held block on 52208, differing from the first block from its first flash on 47069; a second pointer
 * group, a toggling code, on 2836; a third block on 519. So a code kept whole is its carrier and, per group, up to
 * three trains. The figures are of that moment; the script gives today's, and this test asserts the configurations
 * below.
 *
 * **Sources**: `reference/config-format/infrared-records.md`, `reference/infrared/sending.md`, "How Logitech's
 * compiler spells a block", and the archive sections 61, 82, 92 and 174. Logitech's client compiles nothing on the
 * machine and reads no stored record, so nothing of theirs answers this.
 *
 * **Which models**: the reader and the writer take no model. The configurations below are of the Harmony One, 600,
 * 650, 700, 300, 350, 885, 880 and 525.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { sameBytes } from '@freeharmony-sdk/base/bytes';
import { require_, skipUnless } from '@freeharmony-sdk/lab';

import { payloadOf } from '../../src/container/ezhex.ts';
import { parse, type Container } from '../../src/container/gspm.ts';
import {
  IR_BLOCK_TAIL,
  IR_CLASS_STREAM,
  IR_POINTERS_PER_GROUP,
  irBlockWords,
  irBuildBlock,
  irBuildRecord,
  irCarrier,
  irClass,
  irGroups,
  irHeaderPointers,
  irRecordStart,
} from '../../src/infrared/ir.ts';
import { pulsesOfWords } from '../../src/infrared/irda.ts';
import { mergedIntervals, type Pulse } from '../../src/infrared/irframe.ts';
import { compiledBlockWords } from '../../src/shared/infrared.ts';
import { pulsesOfRun } from '../../src/recipe/recipe.ts';
import { keptCode } from '../../src/recipe/takeover.ts';

/** The bytes of a container from `address` on, `length` of them. */
function stored(c: Container, address: number, length: number): Uint8Array {

  const at = c.blobOffsetOf(address)!;

  return c.blob.subarray(at, at + length);

}

/**
 * Whether the record at `address` comes back whole: its header written again from its carrier and its pointers, and
 * each block it names from its durations, `write` turning a block's durations and its place in the group into bytes.
 * A record of another class than 1 does not, its blocks being no durations.
 */
function comesBack(
  c: Container,
  address: number,
  write: (train: readonly Pulse[], slot: number) => Uint8Array,
): boolean {

  if (irClass(c, address) !== IR_CLASS_STREAM) return false;

  const start = irRecordStart(c, address)!;
  const pointers = irHeaderPointers(c, address);
  const header = irBuildRecord({
    periodNs: irCarrier(c, address)!.periodNs,
    start,
    pointers,
  });

  if (!sameBytes(stored(c, start, header.bytes.length), header.bytes)) return false;

  return pointers.every((pointer, at) => {

    if (pointer === 0) return true;

    const words = irBlockWords(c, pointer)!;
    // The block's durations, its closing zero word left off, since the writer closes a block itself.
    const train = pulsesOfWords(words.slice(0, -1));

    return sameBytes(stored(c, pointer, 2 * words.length), write(train, at % IR_POINTERS_PER_GROUP));

  });

}

/** A block written word for word, each duration as it was read. */
const asStored = (train: readonly Pulse[]): Uint8Array => irBuildBlock(train.map((one) => ({
  mark: one.mark,
  microseconds: one.us,
})));

/**
 * The control: a block joined into intervals and spelt as Logitech's compiler spells one, the closing microsecond
 * carved off every block but a tail, `compiledBlockWords`.
 */
const asJoined = (train: readonly Pulse[], slot: number): Uint8Array => irBuildBlock(compiledBlockWords(
  mergedIntervals(train),
  0,
  { carve: slot !== IR_BLOCK_TAIL },
));

/** Every record a configuration's infrared table names, each once. */
function records(c: Container): number[] {
  return [...new Set(irGroups(c)!.flatMap((group) => group.addresses))];
}

// Per configuration: its records, those that come back word by word, and those that come back joined.
const COMPILES = [
  ['one_config', 328, 328, 268],
  ['one_steps_config', 689, 689, 566],
  ['h650_steps_config', 501, 501, 501],
  ['h600_config', 186, 186, 133],
  ['h700_config', 350, 350, 350],
  ['h350_config', 130, 130, 0],
  ['h300_config', 79, 79, 79],
  ['h885_b_config', 421, 421, 327],
  ['arch8_config_a', 234, 234, 71],
  ['h525_config', 200, 0, 0],
] as const;

for (const [name, all, back, joined] of COMPILES) {
  test(`${name}: ${back} of its ${all} records come back whole read into pulses and written again, and ${joined} joined into intervals`, skipUnless(name), () => {

    const c = parse(payloadOf(require_(name)));
    const found = records(c);

    assert.deepEqual(
      [
        found.length,
        found.filter((address) => comesBack(c, address, asStored)).length,
        found.filter((address) => comesBack(c, address, asJoined)).length,
      ],
      [all, back, joined],
    );

  });
}

test('a record whose block is written otherwise does not come back', skipUnless('h650_steps_config'), () => {

  const c = parse(payloadOf(require_('h650_steps_config')));
  const first = records(c)[0]!;

  // One microsecond less on the first duration of every block: the comparison sees it.
  const shifted = (train: readonly Pulse[]): Uint8Array => asStored(train.map((one, at) => (at === 0
    ? { mark: one.mark, us: one.us - 1 }
    : one)));

  assert.deepEqual([comesBack(c, first, asStored), comesBack(c, first, shifted)], [true, false]);

});

test('one_config: a record holding two durations of one kind side by side is kept with a 0 between them in its run, and the run gives its bytes back', skipUnless('one_config'), () => {

  const c = parse(payloadOf(require_('one_config')));

  // The records that come back word by word and not joined: each holds two durations of one kind side by side.
  const paired = records(c).filter((address) => comesBack(c, address, asStored) && !comesBack(c, address, asJoined));

  // Each kept as a document states it, its runs in the order of its pointers, and every run a 0 inside it, a 0 after
  // the first entry, where two durations of one kind stand side by side.
  const runsOf = (address: number) => {
    const code = keptCode(c, address)!;
    const group = (one: { learned: readonly number[]; held?: readonly number[]; release?: readonly number[] }) => [
      one.learned,
      one.held,
      one.release,
    ];
    return [...group(code), ...(code.toggled === undefined ? [] : group(code.toggled))];
  };
  const inside = paired.filter((address) => runsOf(address).some((run) => run !== undefined && run.indexOf(0, 1) > 0));

  // Every block written again from the run read back gives the stored bytes, the two durations two words again.
  const back = paired.filter((address) => irHeaderPointers(c, address).every((pointer, at) => {
    if (pointer === 0) return true;
    const run = runsOf(address)[at]!;
    const words = irBlockWords(c, pointer)!;
    return sameBytes(stored(c, pointer, 2 * words.length), asStored(pulsesOfRun(run)));
  }));

  assert.deepEqual([paired.length, inside.length, back.length], [60, 60, 60]);

});
