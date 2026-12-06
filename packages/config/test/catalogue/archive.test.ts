/**
 * Reading Logitech's own protocol definitions out of the Harmony infrared archive.
 *
 * **The calibration is the point of this file.** The archive is somebody else's transcription of
 * Logitech's database, and the reason to believe it is that our own measurements agree with it: 30 of
 * the 31 frame rhythms in `PROTOCOLS` are reproduced from Logitech's definition field for field, none
 * disagrees, and the two measurements have nothing in common. Ours came off configurations their
 * compiler produced and off records real remotes were carrying; theirs was fetched from their service.
 *
 * The tests skip without a checkout, exactly as the corpus tests skip without a lab. There are
 * deliberately **no fixtures**: a few of the archive's files checked in here would be its JSON in this
 * repository, which decision 15 forbids, and the drift guard is the schema version instead.
 */
import assert from 'node:assert';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { IR_ARCHIVE_SAMPLE, skipWithoutIrArchiveSample } from '@freeharmony-sdk/lab';
import {
  ARCHIVE_SCHEMA_VERSION, ArchiveError, blockOfDefinition, familiesOfRhythm, periodOfCarrier, rhythmKey,
  rhythmOfDefinition, type BlockRefusal, type ConversionRefusal,
} from '../../src/catalogue/archive.ts';
import { archiveManifest, archiveProtocols, catalogueByRhythm, segmentLengthsModule } from '../../src/catalogue/archive.node.ts';
import { pulsesOfBlock, type BiphaseTimings, type BlockTail, type FrameTimings, type Pulse }
  from '../../src/infrared/irframe.ts';
import { PROTOCOLS, type StatedProtocol } from '../../src/infrared/protocols.ts';
import { blockOfStatedCode, pulsesOfStatedCode, statedProtocol } from '../../src/infrared/stated.ts';

/**
 * The entries somebody here measured, which is the only population this file may compare.
 *
 * **A stated row agrees with the catalogue by construction**, having been generated out of it, so
 * counting one as agreement is circular and would turn the calibration below into a tautology that
 * grows more convincing the more rows are added. 424 of the table's 461 entries are of that kind.
 */
const MEASURED = PROTOCOLS.filter((one) => one.source !== 'stated');

/** A table row as the shape a lookup takes, or undefined where the row is neither shape. */
function shapeOf(row: StatedProtocol): { timings?: FrameTimings; biphase?: BiphaseTimings } | undefined {
  if (row.header !== undefined) return { timings: timingsOf(row)! };
  return row.biphase === undefined ? undefined : { biphase: row.biphase };
}

/** A table row as a `FrameTimings`, or undefined where the row is not a frame row at all. */
function timingsOf(row: StatedProtocol): FrameTimings | undefined {
  if (row.header === undefined) return undefined;
  return {
    header: row.header, flat: row.flat!, zero: row.zero!, one: row.one!, carries: row.carries!,
    ...(row.oneMark === undefined ? {} : { oneMark: row.oneMark }),
    ...(row.firstMark === undefined ? {} : { firstMark: row.firstMark }),
  };
}

test('the archive states a schema version, and an unknown one is refused', () => {
  // The refusal is the whole guard, so it is asserted before anything is read through it. A reader that
  // carries on against a layout it does not know produces durations nobody can tell from correct ones.
  const fake = mkdtempSync(join(tmpdir(), 'harmony-archive-'));
  // One past the pinned version rather than a literal: the literal was 2, and it stopped being a later
  // version the day the archive published version 2 and the pin moved to it.
  writeFileSync(join(fake, 'manifest.json'),
    JSON.stringify({ schemaVersion: ARCHIVE_SCHEMA_VERSION + 1, counts: {} }));
  assert.throws(() => archiveManifest(fake), ArchiveError, 'a later schema version must refuse');
  const empty = mkdtempSync(join(tmpdir(), 'harmony-archive-'));
  assert.throws(() => archiveManifest(empty), ArchiveError, 'no manifest at all must refuse');
});

test('the carrier is the truncated reciprocal, not the rounded one', () => {
  // Section 41's convention, and getting it the other way round reported 30 of 37 families as
  // disagreeing with this archive by one nanosecond. 38 kHz is 26315 and not 26316.
  assert.equal(periodOfCarrier(38000), 26315);
  assert.equal(periodOfCarrier(36400), 27472);
  assert.equal(periodOfCarrier(40000), 25000);
  // The control: rounding would give a different answer for the first two and the same for the third,
  // so a test using only 40 kHz could not tell the two rules apart.
  assert.notEqual(periodOfCarrier(38000), Math.round(1e9 / 38000));
});

test('every protocol definition in the archive reads or says why not', { ...skipWithoutIrArchiveSample() },
  () => {
    const manifest = archiveManifest(IR_ARCHIVE_SAMPLE!);
    assert.equal(manifest.schemaVersion, ARCHIVE_SCHEMA_VERSION);
    const all = archiveProtocols(IR_ARCHIVE_SAMPLE!);
    // Exact, per the house rule, and it is the archive's own count: 685 files, of which `index.json` is
    // the archive's index of the other 684 and not a definition. Counting it is what made an early
    // reading here report 685 families.
    assert.equal(all.length, 684);
    assert.equal(manifest.counts['protocols'], 684);

    const refusals = new Map<ConversionRefusal, number>();
    let read = 0;
    let frames = 0;
    let biphases = 0;
    let cells = 0;
    /** Symbols a family declares and never defines, which is a refusal at emit time and not here. */
    let emptyCells = 0;
    for (const one of all) {
      const rhythm = rhythmOfDefinition(one);
      if ('refusal' in rhythm) {
        refusals.set(rhythm.refusal, (refusals.get(rhythm.refusal) ?? 0) + 1);
        continue;
      }
      read += 1;
      if (rhythm.cells !== undefined) cells += 1;
      else if (rhythm.biphase === undefined) frames += 1;
      else biphases += 1;
      // Whatever is read is read whole.
      assert.ok(rhythm.periodNs > 0, one.name);
      const t = rhythm.timings;
      const b = rhythm.biphase;
      const c = rhythm.cells;
      assert.equal([t, b, c].filter((one) => one !== undefined).length, 1,
                   `${one.name} states one shape and never two`);
      if (c !== undefined) {
        // A cell table is read whole or not at all: one cell per symbol value. A **missing** cell would
        // send a frame whose digit has no shape; an **empty** one is a symbol the family declares and
        // never defines, which two of them do, and that is refused in the emitter by the code that
        // reaches it rather than here by the family that declares it. Section 233.
        assert.equal(c.cells.length, 1 << c.bits, one.name);
        for (const cell of c.cells) assert.notEqual(cell, undefined, one.name);
        emptyCells += c.cells.filter((cell) => cell.length === 0).length;
      } else if (t !== undefined) {
        assert.ok(t.flat > 0 && t.zero > 0 && t.one > 0, one.name);
        assert.notEqual(t.zero, t.one, one.name);
      } else {
        assert.ok(b!.mark > 0 && b!.space > 0, one.name);
      }
    }
    // **The refusals are named with their counts, because each names a shape still to be read**, and a
    // total alone would let one bucket grow while another shrank. There is **one** bucket left, section
    // 233, and it is the one nothing can do anything about: three definitions state no segments at all,
    // so there is nothing in them to read.
    //
    // Everything else that stood here has been read rather than explained away. The two largest, one
    // interval per bit and a header that is not one mark and one space, went when a two cell family that
    // fits none of the specific readings turned out to be a **cell table of two**: the table states the
    // whole cell, so a rhythm that will not split into a constant half and a carried one does not have
    // to. The last two, a cell of a base that states no intervals, went when an empty cell stopped being
    // a fact about the family and became a fact about a code that reaches it.
    assert.deepEqual([...refusals.entries()].sort((a, b) => b[1] - a[1]), [['no segments', 3]]);
    // 681 read, in the three shapes our table has: 357 frames, 102 biphase and 222 cell tables. The
    // biphase half was added in section 227's second pass and took the reading from 357; the cell tables
    // were added in section 231 and took it from 459, and the two cell fallback of section 233 took it
    // from 599.
    assert.equal(read, 681);
    assert.equal(frames, 357);
    assert.equal(biphases, 102);
    assert.equal(cells, 222);
    // Two symbols in the whole catalogue are declared and left empty, `Ferguson 9 Bit Toggle`'s fourth
    // and six of `iMonFixed2`'s sixteen. Asserted exactly, because the point of carrying them is that
    // they are rare enough for the codes that avoid them to be worth reading.
    assert.equal(emptyCells, 7);
    assert.equal(read + [...refusals.values()].reduce((n, one) => n + one, 0), 684);
  });

test('our own measurements agree with Logitech\'s definitions, thirty four of thirty five',
  { ...skipWithoutIrArchiveSample() }, () => {
    const catalogue = catalogueByRhythm(IR_ARCHIVE_SAMPLE!);
    const agreed: string[] = [];
    const absent: string[] = [];
    const disagreed: string[] = [];
    let noReading = 0;
    for (const row of MEASURED) {
      const shape = shapeOf(row);
      if (shape === undefined) { noReading += 1; continue; }
      const hits = familiesOfRhythm(catalogue, row.periodNs, shape).map((one) => one.family);
      if (hits.length === 0) absent.push(row.family);
      else if (hits.includes(row.family)) agreed.push(row.family);
      else disagreed.push(`${row.family} is ${hits.join(' or ')} in the catalogue`);
    }
    // **Nothing disagrees, and that is the assertion that matters.** A disagreement would mean one of
    // the two is wrong about a rhythm, and the rule then is to reproduce it, find an external answer and
    // say which copy was wrong before changing either.
    assert.deepEqual(disagreed, []);
    // 30 of 31 when only frames were read, section 227's first pass; 34 of 35 once biphase was read
    // too, and all four of our biphase rows agree, half cells, polarity and lead in pulse for pulse.
    assert.equal(agreed.length, 34);
    // The one absence is named rather than counted, since a growing absence list is a converter losing
    // ground. `MitsubishiO1 Dual 8 16 Bit` sends two codes inside one frame, `Code0:8` then `Code1:8`
    // with a structural space between them, which is not the one cell per bit shape this reads.
    assert.deepEqual(absent, ['MitsubishiO1 Dual 8 16 Bit']);
    // The two with no reading at all are the base four and long toggle shapes, whose definitions state
    // a digit width and a repeat count that this converter does not read.
    assert.deepEqual(MEASURED.filter((one) => shapeOf(one) === undefined).map((one) => one.family),
                     ['Galaxis 16 Bit Quad Toggle', 'Philips Hurd 16 Bit LongToggle']);
    assert.equal(noReading, 2);
    assert.equal(agreed.length + absent.length + noReading, MEASURED.length);
  });

test('Logitech\'s catalogue names the four rhythms their analyser named wrongly',
  { ...skipWithoutIrArchiveSample() }, () => {
    // **The measurement behind the rename of 31 August 2026.** Every corpus measured entry in the table
    // took its family from Logitech's analyser, section 160 retired that as evidence for a rhythm, and
    // all three of the entries so named were wrong. Their catalogue states the rhythm, so the rhythm
    // identifies the family, and each of these four is unambiguous: exactly one catalogue family holds
    // it.
    const catalogue = catalogueByRhythm(IR_ARCHIVE_SAMPLE!);
    for (const [family, heardAs] of [['Toshiba 32 Bit', 'MemorexO1 32 Bit'],
                                     ['Roku 32 Bit 1', 'MemorexO1 32 Bit'],
                                     ['Sharp 48 Bit 2', 'SharpO1 48 Bit'],
                                     ['PanasonicV2 48 Bit', 'SharpO1 48 Bit']]) {
      const row = PROTOCOLS.find((one) => one.family === family);
      assert.ok(row !== undefined, family);
      assert.equal(row.heardAs, heardAs, `${family} records what the analyser called it`);
      const hits = familiesOfRhythm(catalogue, row.periodNs, shapeOf(row)!);
      assert.deepEqual(hits.map((one) => one.family), [family],
                       `${family} is the only catalogue family with this rhythm`);
    }

    // **The two names their analyser used are real catalogue families with other rhythms**, which is
    // what makes this a mis-attribution rather than a vocabulary difference. Their `SharpO1 48 Bit` is a
    // 38.2 kHz protocol and neither row named that was at 38.2 kHz; their `MemorexO1 32 Bit` is the
    // textbook NEC rhythm and the entry under that name held Toshiba's.
    const all = archiveProtocols(IR_ARCHIVE_SAMPLE!);
    const sharpO1 = all.find((one) => one.name === 'SharpO1 48 Bit');
    assert.equal(sharpO1?.carrierHz, 38200);
    assert.equal(periodOfCarrier(38200), 26178);
    // Not "no entry is at 38.2 kHz", which is false: `RCAV1 LF 24 Bit` is, and asserting the wider
    // claim is how this test failed on its first run. The claim is about the two renamed rows.
    assert.deepEqual(PROTOCOLS.filter((one) => one.heardAs === 'SharpO1 48 Bit')
                       .map((one) => one.periodNs), [26315, 27472]);
    // No **measured** entry wears that name, and the real family is in the table as a stated entry at
    // its own carrier with Logitech's own durations, which is a better statement of the correction than
    // the name's absence was.
    assert.deepEqual(MEASURED.filter((one) => one.family === 'SharpO1 48 Bit'), []);
    const real = PROTOCOLS.filter((one) => one.family === 'SharpO1 48 Bit');
    assert.equal(real.length, 1);
    assert.deepEqual([real[0]!.source, real[0]!.periodNs, real[0]!.flat, real[0]!.zero, real[0]!.one],
                     ['stated', 26178, 410, 420, 1265]);
    const memorexO1 = rhythmOfDefinition(all.find((one) => one.name === 'MemorexO1 32 Bit')!);
    assert.ok(!('refusal' in memorexO1));
    assert.deepEqual([memorexO1.timings!.header, memorexO1.timings!.flat, memorexO1.timings!.zero,
                      memorexO1.timings!.one],
                     [[9000, 4500], 560, 560, 1690]);
    // And our own `MemorexO1 32 Bit` entry, three records of an arch 8 configuration, is that exactly.
    const ours = PROTOCOLS.find((one) => one.family === 'MemorexO1 32 Bit')!;
    assert.deepEqual(timingsOf(ours), memorexO1.timings!);
    assert.deepEqual([ours.codes, ours.exact, ours.spread], [3, 3, 0]);
  });

test('a rhythm can be ambiguous in the catalogue, and the width is what narrows it',
  { ...skipWithoutIrArchiveSample() }, () => {
    const catalogue = catalogueByRhythm(IR_ARCHIVE_SAMPLE!);
    assert.equal(catalogue.size, 629);
    // A cell table family keys on its cells and nothing else, so its key can never collide with a two
    // symbol family's, section 231. 206 of the keys are of that kind, against 222 such families read.
    assert.equal([...catalogue.keys()].filter((one) => one.startsWith('cells/')).length, 206);
    // **33 rhythms are held by more than one family and they must not be collapsed.** Naming one of
    // those by its rhythm is exactly the guess the catalogue lookup replaces, so `familiesOfRhythm`
    // hands back a list and the caller keeps the name it had.
    const shared = [...catalogue.values()].filter((one) => one.length > 1);
    assert.equal(shared.length, 33);

    // The width narrows a rhythm the three Sony families share, which is the case that put a width in
    // the lookup at all: `Sony 12 Bit`, `15` and `20` are one rhythm at 40 kHz.
    const sony = PROTOCOLS.find((one) => one.family === 'Sony 12 Bit')!;
    const timings = timingsOf(sony)!;
    // Six families, not the three the name suggests: the key holds the carrier, the header and the four
    // durations, and Sony's 16, 24 and 40 bit families differ from its 12, 15 and 20 only in how the
    // frame is closed, which is not part of a rhythm.
    const both = familiesOfRhythm(catalogue, sony.periodNs, { timings }).map((one) => one.family);
    assert.deepEqual([...both].sort(), ['Sony 12 Bit', 'Sony 15 Bit', 'Sony 16 Bit', 'Sony 20 Bit',
                                        'Sony 24 Bit', 'Sony 40 Bit']);
    assert.deepEqual(familiesOfRhythm(catalogue, sony.periodNs, { timings }, 12).map((one) => one.family),
                     ['Sony 12 Bit']);
    // A width no family at that rhythm states falls back to the whole list rather than to nothing, so a
    // frame whose wire width differs from its stated keycode width is still found instead of lost.
    assert.equal(familiesOfRhythm(catalogue, sony.periodNs, { timings }, 99).length, 6);
    // And the key itself: a rhythm differing in one duration is a different key, which is what stops a
    // near neighbour being read as a match.
    assert.notEqual(rhythmKey(sony.periodNs, { timings }),
                    rhythmKey(sony.periodNs, { timings: { ...timings, one: timings.one + 1 } }));
  });

test('a stated family can build a code, and most of them cannot build a whole record', () => {
  // **The functional claim behind the 424 rows**: before them the table answered for 37 of Logitech's
  // families, so a device taken from their catalogue could not be written unless it happened to use one
  // of those. This is the check that the rows are usable rather than merely present, and it needs no
  // archive checkout, since the table is committed.
  //
  // One frame family, one whose lead in came from a separate code segment, and one biphase, so all three
  // readings of section 227 are exercised. The durations asserted are Logitech's own, out of their
  // definitions.
  const sharp = pulsesOfStatedCode('SharpO1 48 Bit', 48, 0x123456789ABCn);
  assert.equal(statedProtocol('SharpO1 48 Bit')?.source, 'stated');
  assert.equal(sharp?.length, 98);
  assert.deepEqual(sharp?.slice(0, 4), [{ mark: true, us: 3360 }, { mark: false, us: 1700 },
                                        { mark: true, us: 410 }, { mark: false, us: 420 }]);
  const akai = pulsesOfStatedCode('Akai 32 Bit', 32, 0x20DF10EFn);
  assert.equal(akai?.length, 66);
  assert.deepEqual(akai?.slice(0, 2), [{ mark: true, us: 8850 }, { mark: false, us: 4480 }]);
  const biphase = pulsesOfStatedCode('3B Technology 27 Bit', 27, 0x1234567n);
  assert.equal(biphase?.length, 56);

  // **And none of these three can be written**, which is the limit most of the rows carry with them: a
  // record is a frame plus what follows it, and what follows it does not follow from the bits, section
  // 152. Section 228 lifted it for the 16 whose definition states how many times a repetition is sent,
  // and these three are not among them, which the assertion below is now also asserting.
  for (const family of ['SharpO1 48 Bit', 'Akai 32 Bit', '3B Technology 27 Bit']) {
    assert.equal(statedProtocol(family)?.tail, undefined, family);
    assert.equal(blockOfStatedCode(`G:${family}:()(0x1234)():3`), undefined, family);
  }
});

test('a biphase frame can carry two same sign intervals in a row, and that is the stored form', () => {
  // **Noticed on a stated family and settled on the measured ones**, which is the order that made it a
  // fact rather than a worry. Their `3B Technology 27 Bit` states a lead in of a 260 mark and a 265
  // space, and its clear bit cell opens on a 250 space, so a code whose first bit is clear emits two
  // spaces in a row. On the wire that is one 515 space, so an appliance cannot tell the difference, and
  // the question was whether a stored record keeps them apart or merges them.
  //
  // It keeps them apart. All four biphase families measured here do the same thing on one bit value or
  // the other, whichever leaves the lead in adjacent to a like half, and every one of them reproduces
  // **every** record it was measured over to the microsecond: 710 records between them. So the emitter's
  // output is the stored form and no merge is wanted.
  const train = pulsesOfStatedCode('3B Technology 27 Bit', 27, 0n)!;
  const adjacent = (pulses: readonly { mark: boolean; us: number }[]) =>
    pulses.filter((one, i) => i > 0 && pulses[i - 1]!.mark === one.mark).length;
  assert.equal(adjacent(train), 1);
  assert.deepEqual([train[1], train[2]], [{ mark: false, us: 265 }, { mark: false, us: 250 }]);

  let records = 0;
  for (const row of MEASURED.filter((one) => one.biphase !== undefined)) {
    // One bit value produces the adjacency and the other does not, decided by the polarity, so both are
    // asserted: a family showing it on neither would mean the lead in reading had changed.
    const clear = adjacent(pulsesOfStatedCode(row.family, 8, 0n)!);
    const set = adjacent(pulsesOfStatedCode(row.family, 8, 0xFFn)!);
    assert.deepEqual([clear, set].sort(), [0, 1], row.family);
    assert.equal(row.exact, row.codes, `${row.family} reproduces every record it was measured over`);
    records += row.codes;
  }
  // 533 until the table was generated again and counted Kreatel IP 22 Bit and Microsoft 30 Bit in every compiled
  // sample holding their devices rather than in one.
  assert.equal(records, 710);
});

/**
 * The wire a block sends: consecutive intervals of one sign summed, zero length ones dropped.
 *
 * **The equivalence a block comparison has to be made under**, and not a convenience. Two ways of
 * chunking one gap into stored words send the same signal, and Logitech's compiler does not chunk
 * consistently: `Magnavox 13 Bit`'s 92000 microsecond gap is stored greedily as 32767, 32767 and
 * 26466, while `Microsoft 30 Bit`'s 68643 is stored as 32767, 17938 and 17938, which no greedy rule
 * produces. Comparing stored words would report those as disagreements about the signal, which they
 * are not.
 */
const wireOf = (pulses: readonly Pulse[]): string => {
  const out: number[] = [];
  for (const pulse of pulses) {
    if (pulse.us === 0) continue;
    const value = pulse.mark ? pulse.us : -pulse.us;
    const last = out[out.length - 1];
    if (last !== undefined && Math.sign(last) === Math.sign(value)) out[out.length - 1] = last + value;
    else out.push(value);
  }
  return out.join(',');
};

test('Logitech\'s definitions rebuild every block we measured, twenty nine of twenty nine',
  { ...skipWithoutIrArchiveSample() }, () => {
  // **This is the reason to believe a derived block at all**, and it is the same shape of check as the
  // rhythm calibration above: 29 of the table's rows carry a block measured off Logitech's own
  // compiler, byte for byte, over 3000-odd records between them. Their definitions state a block's
  // shape in a vocabulary of their own, `KeyCode` naming the segments of one repetition and of what
  // precedes it, and the question is whether reading it reproduces those 29.
  //
  // It reproduces all 29 to the microsecond, including the one microsecond their compiler adds to a
  // block's final duration. 28 of them on any code value; `MemorexO1 32 Bit` only on a value of the
  // popcount its own records carry, for the reason its own test below sets out.
  const archive = new Map(archiveProtocols(IR_ARCHIVE_SAMPLE!).map((one) => [one.name, one]));
  const agreed: string[] = [];
  const disagreed: string[] = [];
  for (const row of MEASURED) {
    if (row.tail === undefined) continue;
    const definition = archive.get(row.family);
    const shape = shapeOf(row);
    if (definition === undefined || shape === undefined) { disagreed.push(row.family); continue; }
    const read = rhythmOfDefinition(definition);
    if ('refusal' in read) { disagreed.push(row.family); continue; }
    const bits = read.bits ?? 16;
    const mask = (1n << BigInt(bits)) - 1n;
    // Four values rather than one, since a block's pads are solved against the frame's own duration and
    // a derivation that ignored the value would pass on a single one. The last is of popcount 20.
    const values = [0xA5A5A5A5A5A5n, 0x5A5A5A5A5A5An, 0x123456789An, (1n << 20n) - 1n];
    // **The two frames carry different values on purpose.** A dual family alternates the code's two
    // frames, and with one value in both slots the comparison cannot tell frame 0 from frame 1: the
    // control that removes the per repetition restart of the frame index passed until this line did.
    const frames = (value: bigint) => [value & mask, ~value & mask].map((one) => ({ bits, value: one }));
    // The repeat count is **searched** rather than taken from the definition, because the definition
    // states it for only five of these; the next test is what compares those five.
    let repeats: number | undefined;
    for (let n = 1; n <= 8 && repeats === undefined; n += 1) {
      const built = blockOfDefinition(definition, n);
      if ('refusal' in built) break;
      const same = values.every((value) => {
        try {
          return wireOf(pulsesOfBlock(shape, frames(value), row.tail!))
            === wireOf(pulsesOfBlock(shape, frames(value), built.tail))
            && (row.held === undefined
              || wireOf(pulsesOfBlock(shape, frames(value), row.held))
                === wireOf(pulsesOfBlock(shape, frames(value), built.held)));
        } catch { return false; }
      });
      if (same) repeats = n;
    }
    if (repeats === undefined) disagreed.push(row.family); else agreed.push(row.family);
  }
  // Asserted as the exact population rather than as a count, so a row losing its block or gaining a
  // wrong one names itself.
  assert.deepEqual(disagreed, ['MemorexO1 32 Bit']);
  assert.equal(agreed.length, 28);
  assert.equal(agreed.length + disagreed.length, MEASURED.filter((one) => one.tail !== undefined).length);
});

test('a padded gap can look like a literal one, and MemorexO1 32 Bit is where that bit',
  { ...skipWithoutIrArchiveSample() }, () => {
  // **The one family the calibration above could not match on an arbitrary value, and it is our
  // measurement that is the looser statement rather than theirs.** Their definition pads every copy out
  // to a constant 107600 microseconds, so the gap after the frame depends on how long the frame ran and
  // therefore on the code's bits. Our row states a **literal** gap of 35101, measured because all three
  // of the corpus's records of this family carry the same gap.
  //
  // Both are right **on the three records**, which carry twenty set bits each and so the same frame
  // duration. A padded gap is then indistinguishable from a literal one, and three records could never
  // have told them apart.
  //
  // **Corrected by section 350**: this said every code of the family carries twenty set bits, an address
  // plus a command plus that command complemented. The archive's codes of the family do not: of its 3671
  // distinct codes 22 carry twenty, and the rest anything from 2 to 19, so on those the row's literal gap
  // is not the definition's padded one at any count. Which one Logitech's compiler writes for them no
  // compile here shows. The named code below carries twelve.
  //
  // 35100 is 107600 less the frame at twenty set bits, and the stored 35101 is that plus the one
  // microsecond their compiler adds to a block's last duration. So the two statements agree exactly.
  const definition = archiveProtocols(IR_ARCHIVE_SAMPLE!).find((one) => one.name === 'MemorexO1 32 Bit')!;
  const row = MEASURED.find((one) => one.family === 'MemorexO1 32 Bit')!;
  const shape = shapeOf(row)!;
  const twenty = (1n << 20n) - 1n;
  assert.equal(twenty.toString(2).split('').filter((c) => c === '1').length, 20);
  const frames = [{ bits: 32, value: twenty }];
  const built = blockOfDefinition(definition, 1);
  assert.ok(!('refusal' in built));
  if ('refusal' in built) return;
  assert.equal(wireOf(pulsesOfBlock(shape, frames, built.tail)),
               wireOf(pulsesOfBlock(shape, frames, row.tail!)));
  assert.equal(wireOf(pulsesOfBlock(shape, frames, built.held)),
               wireOf(pulsesOfBlock(shape, frames, row.held!)));
  // And the control: at any other popcount the two part company, which is what makes the agreement
  // above a measurement rather than an accident of a lenient comparison.
  const nineteen = [{ bits: 32, value: (1n << 19n) - 1n }];
  assert.notEqual(wireOf(pulsesOfBlock(shape, nineteen, built.tail)),
                  wireOf(pulsesOfBlock(shape, nineteen, row.tail!)));
  // **And the archive holds such codes**, section 350's correction: one of the family's catalogue codes,
  // twelve set bits, whose table block is not the definition's. The two agree once the gap is the padded
  // one, which is the only difference.
  const archived = 'G:MemorexO1 32 Bit:()(0x4B78A0C0)():3';
  assert.equal((0x4B78A0C0).toString(2).split('').filter((c) => c === '1').length, 12);
  const value = [{ bits: 32, value: 0x4B78A0C0n }];
  assert.equal(wireOf(blockOfStatedCode(archived)!), wireOf(pulsesOfBlock(shape, value, row.tail!)));
  assert.notEqual(wireOf(pulsesOfBlock(shape, value, built.tail)), wireOf(pulsesOfBlock(shape, value, row.tail!)));
  const frameOnly = (pulses: readonly Pulse[]) => wireOf(pulses).split(',').slice(0, -1).join(',');
  assert.equal(frameOnly(pulsesOfBlock(shape, value, built.tail)), frameOnly(pulsesOfBlock(shape, value, row.tail!)));
});

test('the repeat count is stated for five of the blocks we measured, and right on all five',
  { ...skipWithoutIrArchiveSample() }, () => {
  // **The half of a block that is not derivable, and this is the whole evidence about it.** A block is
  // one repetition's shape and how many repetitions go out. The shape is stated in full. The count is
  // `pressMinimumRepeats`, which is stated on 39 of the archive's 684 definitions and null on 645, and
  // `HoldMinimumRepeats` is null on all 684, so a held block's count is never stated at all.
  //
  // Where it is stated for a family we measured it agrees, five times out of five. Where it is not, our
  // own measurement gives 3 on 22 of the 24 and 1 on the other two, so **defaulting it to 3 would fit
  // 22 of 24 and would be a fit to this corpus rather than a derivation**. That is exactly the mistake
  // that put three wrong family names in this table, so no default is taken and a family whose count is
  // unstated gets no block. Section 348 found where the count comes from: the device, which the catalogue
  // composer now uses for such a family. The table stays without a block for it, since a block here
  // would fix one device's count for every device.
  const archive = archiveProtocols(IR_ARCHIVE_SAMPLE!);
  assert.equal(archive.length, 684);
  assert.equal(archive.filter((one) => one.pressMinimumRepeats !== null).length, 39);
  assert.equal(archive.filter((one) => one.definition.HoldMinimumRepeats !== null).length, 0);

  const byName = new Map(archive.map((one) => [one.name, one]));
  const stated = new Map<string, number>();
  for (const row of MEASURED) {
    if (row.tail === undefined) continue;
    const count = byName.get(row.family)?.pressMinimumRepeats;
    if (count !== null && count !== undefined) stated.set(row.family, count);
  }
  assert.deepEqual([...stated.entries()].sort(), [
    ['JerroldO1 16 Bit', 1], ['Logitech 24 Bit', 1], ['Samsung 16 and 20 Bit', 1],
    ['Sony 12 Bit', 3], ['Toshiba 32 Bit', 1],
  ]);
  // Each of the five reproduces our measured block at the count they state, and at no other count, so
  // the agreement is a measurement rather than a coincidence of a permissive comparison.
  for (const [family, count] of stated) {
    const row = MEASURED.find((one) => one.family === family)!;
    const definition = byName.get(family)!;
    const shape = shapeOf(row)!;
    const read = rhythmOfDefinition(definition);
    assert.ok(!('refusal' in read));
    if ('refusal' in read) continue;
    const bits = read.bits ?? 16;
    const mask = (1n << BigInt(bits)) - 1n;
    // Two different values, so a dual family's two frames are distinguishable, per the note above.
    const frames = [0xA5A5A5A5A5A5n & mask, ~0xA5A5A5A5A5A5n & mask].map((value) => ({ bits, value }));
    const ours = wireOf(pulsesOfBlock(shape, frames, row.tail!));
    const at = (n: number): string | undefined => {
      const built = blockOfDefinition(definition, n);
      if ('refusal' in built) return undefined;
      try { return wireOf(pulsesOfBlock(shape, frames, built.tail)); } catch { return undefined; }
    };
    assert.equal(at(count), ours, family);
    assert.notEqual(at(count + 1), ours, `${family} at one repetition more`);
  }
});

test('thirty three stated families carry a whole block, and the other six hundred and eleven a count free repetition and opening',
  () => {
  // The table's own claim, checked without a checkout, since the table is committed. 33 is small and it
  // is the honest number: a stated row gets a block only where the definition states its repeat count,
  // and the other 611 stay buildable rather than writable. That is now the **only** reason a stated row
  // has no block, section 233: the release block and the two padding shapes that used to refuse some of
  // them are read.
  const stated = PROTOCOLS.filter((one) => one.source === 'stated');
  // 644 now: 424 until section 231 read the cell table families, whose bit is which of four or sixteen
  // whole cell shapes goes on the wire rather than which of two lengths, 563 until section 233 read a
  // two cell family as a cell table of two.
  assert.equal(stated.length, 644);
  const withBlock = stated.filter((one) => one.tail !== undefined);
  assert.equal(withBlock.length, 33);
  // A block and a held block go together: one without the other would be a record half writable.
  for (const row of withBlock) assert.notEqual(row.held, undefined, row.family);
  // **The other 611 carry the two blocks that hold no count**: one repetition and the
  // first transmission at one repetition, which is what a Harmony Touch's definition is written from, since
  // a Touch takes its count from the device. No `tail`, so a compiled configuration's builder still refuses.
  const countFree = stated.filter((one) => one.tail === undefined);
  assert.equal(countFree.length, 611);
  assert.equal(countFree.filter((one) => one.held !== undefined && one.opening !== undefined).length, 611);
  // And nothing measured claims to have rebuilt a derived block, since there is no record to rebuild.
  for (const row of withBlock) assert.equal(row.tailExact, undefined, row.family);
  assert.deepEqual(withBlock.map((one) => one.family), [
    'Apex 24 and 16 Bit', 'Auvio 32 Bit', 'Belgacom 16 Bit Quad', 'Cambridge Audio 32 Bit',
    'Canton 32 Bit', 'DLO 32 Bit', 'Dream Multimedia 32 Bit', 'DreamMultimedia 16 Bit Hex',
    'Dvico 32 Bit', 'Entone 24 Bit', 'Entone 56 Bit', 'EntoneV1 24 Bit', 'Galaxis 16 Bit Quad',
    'Idylis 24 Bit', 'iMonFixed2', 'Kathrein 16 Bit Quad Toggle', 'LG 32 Bit',
    'Motorola 16 Bit Quad Toggle', 'Motorola HF 32 Bit', 'Motorola LF 32 Bit', 'MotorolaO1 16 Bit Hex',
    'Multichoice 8 Bit Hex', 'Naxoo 32 Bit', 'Pace 16 Bit Quad', 'Pace 18 Bit Quad Toggle',
    'Pace 4 and 20 Bit', 'PaceO1 16 Bit Quad', 'Quickline 16 Bit', 'Samsung 42 Bit', 'Samsung 42 Bit 2',
    'SamsungO1 32 Bit', 'Toshiba HF 32 Bit', 'Zenith 11 Bit Quad',
  ]);
  // **Four of them send more than one rhythm in a repetition, and the row carries the others**,
  // section 232. This is the assertion that shipped too late once: `carriedFirst` was live in the reader
  // and missing from the generator's template for a run, so a row described a rhythm correctly and
  // emitted the wrong wire. A block whose copies name a shape the row does not hold throws in the
  // emitter, which is the right way round, and is a row nobody can use.
  const alsoRows = withBlock.filter((one) => one.also !== undefined);
  // The count free rows carry theirs too, 47 of the 611, since a repetition that mixes rhythms names them
  // whether or not a count is stated; which ones, exactly, is the naming check below.
  assert.equal(countFree.filter((one) => one.also !== undefined).length, 47);
  assert.deepEqual(alsoRows.map((one) => [one.family, one.also!.length] as const), [
    ['DreamMultimedia 16 Bit Hex', 1], ['Kathrein 16 Bit Quad Toggle', 2],
    ['Motorola 16 Bit Quad Toggle', 2], ['Pace 18 Bit Quad Toggle', 2], ['Zenith 11 Bit Quad', 1],
  ]);
  // Which rhythms each row's block actually names, exactly, against how many the row holds. A row naming
  // a rhythm it does not hold is the omission this exists for, and the pair is asserted rather than a
  // bound on the index, so a row gaining or losing a shape shows up here.
  const naming = PROTOCOLS.map((row) => {
    const named = [...new Set([...(row.tail?.items ?? []), ...(row.held?.items ?? []), ...(row.opening?.items ?? [])]
      .flatMap((item) => ('copy' in item && item.shape !== undefined ? [item.shape] : [])))].sort();
    return [row.family, named, (row.also ?? []).length] as const;
  }).filter(([, named]) => named.length > 0);
  // Every row naming another rhythm names exactly the ones it holds, 1 up to its count, and every row
  // holding one names it, on the five block rows and on the 47 count free ones alike, but for one.
  assert.equal(naming.length, 52);
  // One exception: `LifesizeIconB 17 Bit Toggle` holds a second other rhythm that only its release block
  // names, and the table carries no release, so its blocks name the first alone. The rhythm is written
  // because the generator writes every rhythm the definition's blocks use, release included.
  for (const [family, named, held] of naming) {
    const expected = family === 'LifesizeIconB 17 Bit Toggle' ? [1] : Array.from({ length: held }, (_, i) => i + 1);
    assert.deepEqual(named, expected, family);
  }
  assert.equal(PROTOCOLS.filter((row) => row.also !== undefined).length, 52);
  assert.deepEqual(naming.filter(([family]) => withBlock.some((one) => one.family === family)).map(([f, n, h]) => [f, n, h]), [
    ['DreamMultimedia 16 Bit Hex', [1], 1],
    ['Kathrein 16 Bit Quad Toggle', [1, 2], 2],
    ['Motorola 16 Bit Quad Toggle', [1, 2], 2],
    ['Pace 18 Bit Quad Toggle', [1, 2], 2],
    ['Zenith 11 Bit Quad', [1], 1],
  ]);
  // **And which rows state a pad's own copy period**, section 233, asserted the same way and for the
  // same reason: it is a field of a block item that the generator has to write, and the two before it
  // were each missing for a run.
  const padPeriod = (blocks: readonly ({ readonly items: readonly object[] } | undefined)[]): boolean => blocks
    .flatMap((one) => one?.items ?? []).some((item) => 'pad' in item && (item as { period?: number }).period !== undefined);
  assert.deepEqual(PROTOCOLS.filter((row) => row.tail !== undefined && padPeriod([row.tail, row.held])).map((one) => one.family),
                   ['Dvico 32 Bit', 'Multichoice 8 Bit Hex']);
  // And on the count free rows, which write the same items: 22 of the 611.
  assert.equal(countFree.filter((row) => padPeriod([row.held, row.opening])).length, 22);
  // The cell table families with a block, named with their base. Worth naming, because a block over a
  // cell table is the derivation that had no sample at all before section 231, and the four base four
  // ones with a rhythm each in three segments are what section 232 added.
  assert.deepEqual(withBlock.filter((one) => one.cells !== undefined)
    .map((one) => [one.family, one.cells!.cells.length] as const),
    [['Belgacom 16 Bit Quad', 4], ['DreamMultimedia 16 Bit Hex', 16], ['Galaxis 16 Bit Quad', 4],
     ['iMonFixed2', 16], ['Kathrein 16 Bit Quad Toggle', 4], ['Motorola 16 Bit Quad Toggle', 4],
     ['MotorolaO1 16 Bit Hex', 16], ['Multichoice 8 Bit Hex', 16], ['Pace 16 Bit Quad', 4],
     ['Pace 18 Bit Quad Toggle', 4], ['PaceO1 16 Bit Quad', 4], ['Zenith 11 Bit Quad', 4]]);
});

test('every code segment the archive\'s reader hands on states its header and its trailer inside its atoms and carries no payload, 155 of 155', { ...skipWithoutIrArchiveSample() }, () => {
  // **What leans on it.** A code segment is a fixed run of durations, and both renderers here take it from its
  // atoms alone: the lead in a block is given, `rhythmOfDefinition`, and a Harmony Touch's packet, which turns a
  // code segment into its atoms and nothing else. A code segment also states a header and a trailer. Were those
  // durations beside the atoms rather than among them, both renderers would send a code short of its opening
  // and its close, so this holds that they are among them, on every code segment of the sample the tests read,
  // through `archiveProtocols`, the reader an application's build is handed its definitions by.
  type Atoms = readonly { readonly Type: number; readonly Value: number }[];

  const same = (a: Atoms, b: Atoms): boolean =>
    a.length === b.length && a.every((one, at) => one.Type === b[at]!.Type && one.Value === b[at]!.Value);

  let segments = 0;
  let inside = 0;
  let payloads = 0;

  for (const protocol of archiveProtocols(IR_ARCHIVE_SAMPLE!)) {
    for (const segment of protocol.definition.CodeSegments ?? []) {
      const atoms = segment.Atoms ?? [];
      const header = segment.Header ?? [];
      const trailer = segment.Trailer ?? [];

      segments += 1;
      if (segment.Payload !== null && segment.Payload !== undefined) payloads += 1;

      if (atoms.length > 0
        && same(atoms.slice(0, header.length), header)
        && same(atoms.slice(atoms.length - trailer.length), trailer)) {
        inside += 1;
      }
    }
  }

  assert.deepStrictEqual([segments, inside, payloads], [155, 155, 0]);
});

test('every definition derives a block or says why not', { ...skipWithoutIrArchiveSample() }, () => {
  // The companion to the rhythm reading's refusal census, and for the same reason: one "could not"
  // bucket hides which reading to write next. Counted with the repeat count each definition states, or
  // with three where it states none, since this measures the **shape** and not the count.
  const refusals = new Map<BlockRefusal, number>();
  let derived = 0;
  for (const protocol of archiveProtocols(IR_ARCHIVE_SAMPLE!)) {
    const built = blockOfDefinition(protocol, protocol.pressMinimumRepeats ?? 3);
    if ('refusal' in built) refusals.set(built.refusal, (refusals.get(built.refusal) ?? 0) + 1);
    else derived += 1;
  }
  // 681, from 382 before the cell tables, 486 before a repetition was allowed several rhythms and 504
  // before section 233 read the release block, the code that states no repetition and the two padding
  // shapes. Every definition that has segments at all now derives a block.
  assert.equal(derived, 681);
  // **How many rhythms one repetition sends**, section 232, which is the number that used to be one by
  // assumption: 627 blocks are all one shape, 34 send two, 18 send three and 2 send four. Asserted
  // rather than counted in aggregate, because a block of several shapes is the case a `shape`-free
  // reader emits a third of.
  const perBlock = new Map<number, number>();
  for (const protocol of archiveProtocols(IR_ARCHIVE_SAMPLE!)) {
    const built = blockOfDefinition(protocol, protocol.pressMinimumRepeats ?? 3);
    if ('refusal' in built) continue;
    perBlock.set(built.also.length, (perBlock.get(built.also.length) ?? 0) + 1);
  }
  assert.deepEqual([...perBlock].sort((a, b) => a[0] - b[0]),
                   [[0, 627], [1, 34], [2, 18], [3, 2]]);
  // **One bucket is left and it is the rhythm's own**, section 233: the three definitions that state no
  // segments. Every other reason went, and each went by being read rather than by being explained.
  //
  // The release block is a third block a configuration's record has a pointer for, and Logitech's own
  // renderer appends it to the first transmission. A cycle of no repetitions is a command sent once, so
  // its start block is the whole of it. A padded cycle whose copies state different periods puts the
  // period on the pad rather than on the block. And a segment stating no readable rhythm went with the
  // two cell fallback, since a cell table of two can state any two cells.
  assert.deepEqual([...refusals.entries()].sort((a, b) => b[1] - a[1]),
                   [['the rhythm itself could not be read', 3]]);
  // **One refusal fires for nothing in this archive and is kept as a guard**, which is why it is absent
  // from the map above rather than carrying a zero. A copy that states its constant half last, has a
  // header of its own to serve as the first constant half, and still follows a mark would merge the two
  // into one longer mark. No definition of the 684 is that shape, and a new one would be caught rather
  // than emitted wrongly. Section 230.
  assert.equal(refusals.get('a copy stating its constant half last follows a mark'), undefined);
  assert.equal(derived + [...refusals.values()].reduce((n, one) => n + one, 0), 684);
});

test('the generated segment length table is what the archive states, so a held press is counted against Logitech\'s figures and not a stale copy', skipWithoutIrArchiveSample(), () => {
  // `src/infrared/segmentlengths.ts` is generated by `make segmentlengths` and read by `longPressFramesOfStatedCode`,
  // section 308. A hand edit or an archive update without a regeneration would count a held power press
  // against lengths nobody stated, and the count would still look plausible.
  const have = readFileSync(join(import.meta.dirname, '..', '..', 'src', 'infrared', 'segmentlengths.ts'), 'utf8');
  assert.equal(have, segmentLengthsModule(IR_ARCHIVE_SAMPLE!));
});
