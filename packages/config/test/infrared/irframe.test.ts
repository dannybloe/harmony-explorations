/**
 * Recovering the bit frame a stored infrared record encodes, sections 133 and 134.
 *
 * Two claims live here and they lean on each other. The frame decoder is what let a scan code be
 * given a button name, because a frame can be compared to a number written down outside this
 * repository where a duration stream can only be compared to another duration stream. And the same
 * decoder is what identified the one structure section 75 had left unexplained, the second pointer
 * group on arch 8, by noticing which records it declined to read.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  FILE_BASED_FAMILY, imagePath, IR_ARCHIVE_SAMPLE, needing, require_, skipUnless, skipWithoutIrArchiveSample, skipWithoutLab,
} from '@freeharmony-sdk/lab';
import { catalogueDriving } from '../../src/catalogue/driving.node.ts';
import { parse } from '../../src/container/gspm.ts';
import { payloadOf } from '../../src/container/ezhex.ts';
import {
  IR_CLASS_STREAM,
  IR_PULSE_MARK,
  IR_PULSE_MAX,
  irBlockWords,
  irCarrier,
  irClass,
  irGroupCount,
  irGroups,
  irHeaderPointers,
  irRecordBlocks,
} from '../../src/infrared/ir.ts';
import type { FrameTimings, Pulse } from '../../src/infrared/irframe.ts';
import { biphaseFrames, blockCopies, frameKey, frameSegments, framesOfPulses, framesOfSegments,
         fromFirstMark, irSendsPerPress,
         irFrame, irFrames, mergedIntervals, pulsesOfBlock, pulsesOfFrame, pulsesOfBiphaseFrame, pulsesOfLongToggle,
         pulsesOfQuad,
         timingsOfBiphase,
         timingsOfFrame }
  from '../../src/infrared/irframe.ts';
import { pulsesOfWords } from '../../src/infrared/irda.ts';
import { compiledBlockWords } from '../../src/compose/compose.ts';
import { keyCodes } from '../../src/inventory/inventory.ts';
import { CALIBRATION_DRAWINGS, NAMED_BY_LOGITECH, drawnKeys, drawnScans } from '../../bin/drawings.ts';
import { longPressBlockOfStatedCode, longPressFramesOfStatedCode, pulsesOfStatedCode, statedProtocol, timingsOf } from '../../src/infrared/stated.ts';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

function load(name: string) {
  const p = imagePath(name);
  return p ? parse(new Uint8Array(readFileSync(p))) : undefined;
}

/** The same, but a missing sample throws with its name instead of shrinking a corpus wide claim. */
function mustLoad(name: string) {
  return parse(require_(name));
}

/**
 * Every container in the corpus wide population, which is `CONTAINERS` in `test/container/golden.test.ts`. Kept
 * as its own list rather than imported, because this test wants the ones with an infrared table and
 * says so by skipping the rest at runtime.
 */
const CONTAINERS = [
  'one_config',
  'one_config_unprogrammed',
  'h600_config',
  'h700_config',
  'h700_config_2',
  'h525_config',
  'h525_config_2',
  'arch8_config_a',
  'arch8_config_b',
  'arch8_config_c',
  'arch8_config_d',
  'arch8_config_880',
  'arch8_config_885',
  'one_spare_before_sync',
  'one_spare_after_sync',
  'calibration_one',
  'calibration_h600',
];

/**
 * Every user config in the lab: what a remote was actually programmed with.
 *
 * **It was the nine configs section 32 quoted** until 14 August 2026, on the reasoning that keeping
 * that population made the counts comparable to the document's. That is the wrong trade, and section
 * 140 is why: the same reasoning had eight Python test classes each carrying their own literal of ten,
 * and widening them turned up five claims that were properties of the samples rather than of the
 * format. A count in a document is cheap to update; a population nobody widens is not cheap at all.
 *
 * Arch 9 (Harmony 525) is in the list even though its records use class 5 and carry no frame here,
 * because a decoder declining to read them is part of the assertion rather than a gap in it.
 *
 * Derived from `CONTAINERS` rather than written out, because two lists of fifteen names in one file
 * are two lists to keep in step and the file already holds the other one. What it removes is the two
 * calibration configs, which are synthetic and are deliberately outside any corpus wide total. The
 * Python mirror is `lab.USER_CONFIGS`.
 */
const CALIBRATION = ['calibration_one', 'calibration_h600'];
const SECTION_32_CONFIGS = CONTAINERS.filter((name) => !CALIBRATION.includes(name));

/**
 * Header timings as a tolerance band, against the bit count the protocol specifies.
 *
 * The bands are wide because the corpus holds several calibrations of each: NEC turns up as 8990/4490
 * and as 9000/4500, Kaseikyo as 3364/1682, 3460/1730 and 3480/1730.
 */
const PROTOCOLS: readonly [string, number, number, number, number, number][] = [
  ['NEC 9000/4500', 8900, 9100, 4400, 4600, 32],
  ['Kaseikyo 3456/1728', 3350, 3520, 1650, 1760, 48],
];

test(
  'the header timings and the bit count name the same protocol',
  skipUnless(...SECTION_32_CONFIGS),
  () => {
    // Section 32's closure. Two numbers from opposite ends of the record, computed independently: the
    // header timings are the first mark and space of the block, and the bit count comes from splitting
    // the pairs after it. Neither is derived from the other.
    //
    // **It lived in `tests/config_format/test_gspm.py` until section 139 and it is a real closure again.** Two
    // things were wrong with it there. The run it measured belonged to a **neighbouring** record,
    // because the locator searched from a fixed offset instead of following the header's pointers, and
    // it passed because records in one device group usually share a protocol. And Python had grown a
    // second frame decoder to do the splitting, which disagreed with this one about 37 records of
    // `arch8_config_a`: it assumed pulse distance where this one tries both conventions and refuses a
    // record reading as neither. The Python decoder is gone.
    const seen = new Map<string, number>();
    let framed = 0;
    let records = 0;
    for (const name of SECTION_32_CONFIGS) {
      const c = mustLoad(name);
      for (const group of irGroups(c) ?? []) {
        for (const record of group.addresses) {
          records += 1;
          const frame = irFrame(c, record);
          if (frame === undefined) continue;
          framed += 1;
          const first = irHeaderPointers(c, record)[0];
          const words = first === undefined ? undefined : irBlockWords(c, first);
          if (words === undefined) continue;
          const lead = words.findIndex((w) => w & IR_PULSE_MARK);
          const space = words[lead + 1];
          if (lead < 0 || space === undefined) continue;
          const mark = (words[lead] as number) & IR_PULSE_MAX;
          for (const [label, m0, m1, s0, s1, want] of PROTOCOLS) {
            if (mark < m0 || mark > m1) continue;
            if ((space & IR_PULSE_MAX) < s0 || (space & IR_PULSE_MAX) > s1) continue;
            seen.set(label, (seen.get(label) ?? 0) + 1);
            assert.equal(
              frame.bits,
              want,
              `${name}: ${label} at 0x${record.toString(16)} carries ${frame.bits} bits`,
            );
          }
        }
      }
    }
    assert.deepEqual({ records, framed }, { records: 4147, framed: 3020 });
    // Both populations, so the closure cannot be satisfied by finding nothing.
    assert.deepEqual(
      [...seen].sort(),
      [
        ['Kaseikyo 3456/1728', 670],
        ['NEC 9000/4500', 1567],
      ],
    );
  },
);

test('a pulse width frame keeps its last bit, which is what the removed decoder dropped',
  skipUnless('calibration_one', 'calibration_h600'), () => {
  // **The measurement that settles section 139 entry 8**, and it needed the two configs Logitech
  // compiled to our own specification, because they are the only samples whose answer is known from
  // outside the bytes.
  //
  // `src/harmony/gspm.py` had a second frame decoder for a day. It assumed pulse distance and measured
  // the space, so on a pulse **width** code, where the bit is the mark and the final space is the gap,
  // it tested the gap before pushing and dropped the last bit. Measured over the same block words, with
  // the header reading held constant so only the decoder varies: the two agree on every pulse distance
  // record and differ on 100 of the 241 both accept, by exactly one bit, all of them `carries: 'mark'`.
  //
  // Which one is right is not a matter of taste. This decoder reads 12 and 15 bits with a 600 and 1200
  // microsecond split, which is Sony SIRC: a 600 unit, a long mark for a one, and 12 and 15 bit
  // variants. The other read 11 and 14, which are not a width any protocol has. So the removal is
  // demonstrated rather than argued, and section 133's button names were produced by the decoder that
  // was right.
  //
  // The mechanism was already written down in `irframe.ts`, in the docstring on `decode`: the trailing
  // gap arrives **with** the last bit, not instead of it. The decoder that kept the lesson is the one
  // that had been checked against a catalogue of named commands.
  for (const name of ['calibration_one', 'calibration_h600']) {
    const c = mustLoad(name);
    const widths = new Map<string, number>();
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        const frame = irFrame(c, record);
        if (frame === undefined || frame.carries !== 'mark') continue;
        widths.set(`${frame.bits}:${frame.short}:${frame.long}`, (widths.get(`${frame.bits}:${frame.short}:${frame.long}`) ?? 0) + 1);
      }
    }
    // Both counts, so the claim cannot be satisfied by finding none of one kind. The two models carry
    // the same three devices, which is why the split is identical.
    assert.deepEqual(
      [...widths].sort(),
      [
        ['12:600:1200', 56],
        ['15:600:1200', 44],
      ],
      name,
    );
  }
});

test('a record reads under exactly one convention, or under none', skipWithoutLab(), () => {
  // The closure the whole decoder rests on: under the wrong convention every measured duration is the
  // constant half of the pair, so there is nothing to split and the reading is refused. If that failed
  // the decoder would need to be told the protocol family, and section 133's lookup against a
  // catalogue would have had to guess between two candidate frames per record.
  let one = 0;
  let none = 0;
  let both = 0;
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        const readings = irFrames(c, record).length;
        if (readings === 2) both += 1;
        else if (readings === 1) one += 1;
        else none += 1;
      }
    }
  }
  // All three outcomes stated, not floored. `one > 3000` and `both > 0 && none > 0` stood here, and
  // the second is satisfied by a single record of each kind: the claim is a partition of the whole
  // infrared corpus, so the partition is what gets asserted.
  // **`both` is zero now and that is the change section 163 made**, deliberately. Requiring the non
  // carrying half of a frame to be one length is what lets the gap threshold rise far enough to read a
  // protocol whose set bit is a 4505 space, and the records that used to read under both conventions are
  // biphase, so they now read under neither and `biphaseFrames` reads them instead. The count that used
  // to sit in `both` is asserted in the biphase test below, so nothing about that population went
  // unmeasured.
  // **And `none` gained 45 on 24 August 2026**, section 164: merging adjacent durations of one kind,
  // which is what an emitter physically does, takes the reading away from 45 records of three arch 8
  // (Harmony 880) configs that all read the same eight bit value. Nothing else in the corpus moves,
  // because requiring a constant non carrying half already refuses everything the merge would have
  // made ambiguous.
  assert.deepEqual({ one, both, none }, { one: 3502, both: 0, none: 1128 });
});

test('framing a pulse train and framing a record are one decoder', skipWithoutLab(), () => {
  // **The check that keeps there being one decoder.** `framesOfPulses` was added on 22 August 2026 for a
  // caller with the durations and not the file: FreeHarmony holds a command's marks and spaces in its own
  // model and wanted the frame, so that a code can be matched against a catalogue of named commands. The
  // alternative was a second decoder in that repository, which is the state this workspace's oldest rule
  // is about, and the failure mode is two right copies until one of them moves.
  //
  // So `irFrames` is a wrapper over it now, and this asserts they agree on every record in the corpus by
  // taking the same pulse train the long way round: out of the block, through the model's own shape, and
  // back in. A count of agreements would pass on a decoder that returned nothing, so the population is
  // asserted too.
  let compared = 0;
  let framed = 0;
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        const first = irHeaderPointers(c, record)[0];
        if (!first) continue;
        const words = irBlockWords(c, first);
        if (!words) continue;
        // The shape a caller outside this package has: marks and spaces, the terminating zero dropped,
        // and the leading gap left in, since trimming it is knowing the format.
        const train = words
          .filter((word) => (word & IR_PULSE_MAX) !== 0)
          .map((word) => ({ mark: (word & IR_PULSE_MARK) !== 0, us: word & IR_PULSE_MAX }));
        const throughPulses = framesOfPulses(train).map(frameKey);
        const throughRecord = irFrames(c, record).map(frameKey);
        assert.deepEqual(throughPulses, throughRecord, `${name} record ${record}`);
        compared += 1;
        framed += throughRecord.length;
      }
    }
  }
  // The same population as the partition above, and the same total number of readings, so this cannot
  // pass by comparing two empty lists.
  assert.equal(compared, 4630);
  // 3502 readings and nothing ambiguous, per the partition above.
  assert.equal(framed, 3502);
});

test('a two group record is biphase, and the reverse no longer holds', skipWithoutLab(), () => {
  // **This was a biconditional and section 163 spent one direction of it.** It used to say that reading
  // under **both** carrier conventions lands on exactly the population carrying a second pointer group,
  // 148 records, in every container and nowhere else. Requiring the non carrying half of a frame to be
  // one length, which is what lets the gap threshold rise far enough to read `JerroldO1 16 Bit`, takes
  // those records to reading under neither convention, so the ambiguity that was the detector is gone.
  //
  // What is left is the direction that carries the meaning, and it is checked here against the reader
  // that names the cause rather than against an artefact: every two group record is a biphase code. The
  // reverse fails and the count says by how much, because 109 records of a set top box are biphase with
  // one group, and stating that is what stops this reading as a biconditional it is not.
  //
  // The counter below exists because a biconditional over an empty population is vacuously true, and
  // `if (!c) continue` used to stand here, so a partial lab reported the property held everywhere.
  let containers = 0;
  let records = 0;
  let twoGroups = 0;
  let allBiphase = 0;
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    containers += 1;
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        // Class 1 only, and the reason is on the decoder's side rather than the header's. Byte `+11`
        // is a real group count on class 5 too, 61 records on arch 9, but a class 5 record stores no
        // duration stream at the record at all, section 82, so no convention can read it and the left
        // half of the biconditional is empty by construction. This restriction was added because the
        // test failed on an arch 9 record, and the first explanation written for it, that the count
        // byte means something else there, is wrong and `reference/config-format/infrared-records.md` says so.
        if (irClass(c, record) !== IR_CLASS_STREAM) continue;
        records += 1;
        const first = irHeaderPointers(c, record)[0];
        const words = first === undefined ? undefined : irBlockWords(c, first);
        if (words === undefined) continue;
        const train = fromFirstMark(pulsesOfWords(words));
        const biphase = biphaseFrames(train).length > 0;
        const twoGroup = irGroupCount(c, record) === 2;
        // The direction that holds, asserted per record.
        if (twoGroup) assert.ok(biphase, `${name} 0x${record.toString(16)} declares two groups and is not biphase`);
        if (twoGroup) twoGroups += 1;
        if (biphase) allBiphase += 1;
        // And no two group record reads under any carrier convention any more, which is the other half
        // of what the flat length rule did.
        if (twoGroup) assert.equal(irFrames(c, record).length, 0, `${name} 0x${record.toString(16)}`);
      }
    }
  }
  assert.equal(containers, CONTAINERS.length, 'a container went unread');
  // Exact, and the comment it replaces was wrong about what it counted: these are class 1 records,
  // the ones with a duration stream at the record, which is the population this is over.
  assert.equal(records, 4323, `${records} class 1 records were compared`);
  // The population section 134 measured, unchanged by any of this.
  assert.equal(twoGroups, 148);
  // And the reverse, stated as the number rather than left implicit: 109 more records are biphase and
  // declare one group, all of them one contributor's set top box, section 163.
  assert.equal(allBiphase, 257);
});

test('arch 9 stores no duration stream to decode', skipUnless('h525_config'), () => {
  // Class 5 keeps its durations one level down, in a shared symbol table, section 82. So the decoder
  // reads nothing at all, and that is right rather than a gap: there is no pulse train at the record.
  const ARCH9_RECORDS: Record<string, number> = { h525_config: 200, h525_config_2: 107 };
  for (const name of ['h525_config', 'h525_config_2']) {
    const c = mustLoad(name);
    let records = 0;
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        records += 1;
        assert.equal(irFrames(c, record).length, 0, `${name} 0x${record.toString(16)}`);
      }
    }
    // Each sample's own count, because `> 100` is a floor the smaller of the two clears by seven.
    assert.equal(records, ARCH9_RECORDS[name], name);
  }
});

/**
 * Section 134: a second pointer group holds the same code with one biphase bit cell inverted.
 */
test('a second pointer group is the same code with one cell swapped', skipUnless('arch8_config_a'), () => {
  for (const name of ['arch8_config_a', 'arch8_config_b', 'arch8_config_c', 'arch8_config_d']) {
    const c = mustLoad(name);
    let records = 0;
    let pairs = 0;
    const offsets = new Set<number>();
    const carriers = new Set<number>();
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        if (irGroupCount(c, record) !== 2) continue;
        records += 1;
        // The `!` on the frequency is the claim that no corpus record is unmodulated: a zero
        // period reports undefined now, since 0 Hz is a real case rather than a missing reading.
        carriers.add(Math.round(irCarrier(c, record)!.hertz!));
        const blocks: number[] = irRecordBlocks(c, record).filter((b) => b);
        // The first group's blocks then the second's, so block `i` and block `i + half` are the same
        // slot of the two groups: once against once, held against held. Section 127 names the slots.
        const trains: number[][] = blocks.map((b) => irBlockWords(c, b) ?? []);
        const half = trains.length / 2;
        for (let i = 0; i < half; i += 1) {
          const a: number[] = trains[i]!;
          const b: number[] = trains[i + half]!;
          // **Asserted rather than skipped.** A `continue` used to stand here, which passed over
          // precisely the disconfirming case: two blocks of different lengths are not one code with a
          // cell inverted, and the claim is that every pair is. Section 134.
          assert.equal(a.length, b.length,
            `${name} 0x${record.toString(16)} block ${i}: the pair differs in length`);
          pairs += 1;
          const differing: number[] = a.map((w, j) => (w === b[j] ? -1 : j)).filter((j) => j >= 0);
          assert.equal(differing.length, 2, `${name} 0x${record.toString(16)} block ${i}`);
          const [p, q] = differing as [number, number];
          assert.equal(q, p + 1, 'the two differing words are adjacent');
          // A swap and not an edit: the same two durations, with the mark and the space exchanged,
          // which is what inverting a biphase cell does and what a changed duration would not be.
          assert.equal(a[p]! & IR_PULSE_MAX, b[q]! & IR_PULSE_MAX);
          assert.equal(a[q]! & IR_PULSE_MAX, b[p]! & IR_PULSE_MAX);
          assert.notEqual(a[p]! & IR_PULSE_MARK, b[p]! & IR_PULSE_MARK);
          offsets.add(p - a.findIndex((w) => w & IR_PULSE_MARK));
        }
      }
    }
    assert.equal(records, 37, `${name} two group records`);
    // 61, not "at least 37". The floor was the record count reused as a bound on a different
    // quantity, so 24 pairs could have gone uncompared without it noticing.
    assert.equal(pairs, 61, `${name} comparable block pairs`);
    // One offset, in every record of every config: a fixed position in the frame, which is what a
    // toggle bit is and what an arbitrary difference between two codes would not be.
    assert.deepEqual([...offsets], [41], `${name} swap offsets`);
    assert.deepEqual([...carriers], [36200], `${name} carrier`);
  }
});

test('those records read as RC6 mode 6', skipUnless('arch8_config_a'), () => {
  // What identifies the protocol family, and therefore why two variants have to be stored: a biphase
  // code cannot be pulse decoded, and the one that carries a toggle needs the sender to alternate it.
  // Everything asserted here comes off the pulse train with a 441 us unit, which is the shortest
  // duration in it.
  const UNIT = 441;
  const c = load('arch8_config_a')!;
  let records = 0;
  for (const group of irGroups(c) ?? []) {
    for (const record of group.addresses) {
      if (irGroupCount(c, record) !== 2) continue;
      records += 1;
      const train = irBlockWords(c, irRecordBlocks(c, record).filter((b) => b)[0]!) ?? [];
      const from = train.findIndex((w) => w & IR_PULSE_MARK);
      // One entry per unit, so a run of two units becomes two entries and the cells line up.
      const units: boolean[] = [];
      for (const w of train.slice(from)) {
        const n = Math.round((w & IR_PULSE_MAX) / UNIT);
        for (let i = 0; i < n; i += 1) units.push(!!(w & IR_PULSE_MARK));
      }
      // The leader is six units of mark and two of space.
      assert.deepEqual(units.slice(0, 8), [true, true, true, true, true, true, false, false]);
      // Then four single width cells, mark before space being a one.
      const cell = (i: number) => (units[8 + 2 * i] === true && units[9 + 2 * i] === false ? 1 : 0);
      assert.equal(cell(0), 1, 'the start bit is always one');
      assert.deepEqual([cell(1), cell(2), cell(3)], [1, 1, 0], 'mode 110, which is mode 6');
      // Then a double width cell, which is the trailer a single width data bit is not.
      assert.deepEqual(units.slice(16, 20), [false, false, true, true]);
    }
  }
  assert.equal(records, 37);
});

/**
 * Section 133: the scan code each drawing names, checked against the configurations it came from.
 *
 * **Three tables, each held once, and the test is that they close.** The drawings in
 * `packages/silhouettes` say which scan code each key is, `drawnScans`. `FRAMES` below says which frames
 * each button sends in the two calibration configurations, which is what Logitech's catalogue and button
 * maps for that setup gave section 133, through an instrument kept outside this repository with the
 * account data it reads. And the configuration itself says which frames each scan code sends, by decoding
 * the records it reaches. A key named wrongly on a drawing makes the third disagree with the other two.
 *
 * Until plan 009's step 3.3 the scan codes and the frames were one table, `reference/button-maps.md`,
 * parsed back out of Markdown here and in four other readers. The frames are a fact about the calibration
 * setup's devices and not about any remote, so they are this test's data; the scan codes are a fact about
 * the remote and are the drawings'. **Keyed by button rather than by scan**, which is what lets one table
 * serve both remotes: the two configurations drive the same three devices, so a button sends the same
 * frames on either, and the test below says so.
 */
const FRAMES: Readonly<Record<string, readonly string[]>> = {
  Number0: ['12:910', '48:40040d009895'],
  Number1: ['12:10', '48:40040d000805'],
  Number2: ['12:810', '48:40040d008885'],
  Number3: ['12:410', '48:40040d004845'],
  Number4: ['12:c10', '48:40040d00c8c5'],
  Number5: ['12:210', '48:40040d002825'],
  Number6: ['12:a10', '48:40040d00a8a5'],
  Number7: ['12:610', '48:40040d006865'],
  Number8: ['12:e10', '48:40040d00e8e5'],
  Number9: ['12:110', '48:40040d001815'],
  NumberPlus: ['48:40040d00c1cc'],
  PrevChannel: ['12:dd0', '48:40040d00c1cc'],
  Menu: ['12:70', '48:40040d00d9d4'],
  Exit: ['12:c70', '48:40040d808a07'],
  Info: ['12:5d0', '48:40040d004944'],
  Guide: ['15:6d25', '48:40040d00414c'],
  Select: ['12:a70', '48:40040d00414c'],
  VolumeUp: ['48:2a4c0280e86a'],
  VolumeDown: ['48:2a4c0288e862'],
  VolumeMute: ['48:2a4c0284e86e'],
  ChannelUp: ['12:90', '48:40040d00525f'],
  ChannelDown: ['12:890', '48:40040d00929f'],
  DirectionLeft: ['12:2d0', '48:40040d00e1ec'],
  DirectionRight: ['12:cd0', '48:40040d00111c'],
  // The two up keys send one command and so do the two down keys, in every activity of both
  // configurations, which is why these four were left as candidates until the devices' own maps decided
  // them, sections 323 and 398. The frames cannot tell them apart and the last test here says so.
  DirectionUp: ['12:2f0', '48:40040d00a1ac'],
  UpArrow: ['12:2f0', '48:40040d00a1ac'],
  DirectionDown: ['12:af0', '48:40040d00616c'],
  DownArrow: ['12:af0', '48:40040d00616c'],
  Play: ['15:2ce9', '48:40040d00505d'],
  Pause: ['15:4ce9', '48:40040d00606d'],
  Stop: ['15:ce9', '48:40040d00000d'],
  Record: ['15:2e9'],
  Rewind: ['15:6ce9', '48:40040d00202d'],
  FastForward: ['15:1ce9', '48:40040d00a0ad'],
  SkipBack: ['15:1ee9', '48:40040d00929f'],
  SkipForward: ['15:5ee9', '48:40040d00525f'],
  // The teletext colour keys, on the Harmony 600 and not on the Harmony One.
  Red: ['15:52e9', '48:40040d80820f'],
  Green: ['15:32e9', '48:40040d8042cf'],
  Yellow: ['15:72e9', '48:40040d80c24f'],
  Blue: ['15:12e9', '48:40040d80028f'],
};

const CALIBRATIONS: readonly [string, string, number, number][] = [
  // the configuration, its model's drawing, how many keys the model has, how many Logitech's maps name
  ['calibration_one', 'one', 44, 36],
  ['calibration_h600', 'h600', 54, 40],
];

/** What a configuration's own bytes say each scan sends: the frames of every record its press reaches. */
function sendsPerScan(c: ReturnType<typeof parse>): Map<number, Set<string>> {
  const sends = new Map<number, Set<string>>();
  for (const binding of keyCodes(c)) {
    if (binding.where !== 'set' || binding.event !== 2) continue;
    for (const code of binding.codes) {
      const record = irGroups(c)![code.group]!.addresses[code.code];
      if (record === undefined) continue;
      const f = irFrame(c, record);
      if (!f) continue;
      if (!sends.has(binding.scan)) sends.set(binding.scan, new Set());
      sends.get(binding.scan)!.add(frameKey(f));
    }
  }
  return sends;
}

test('the drawings name every button Logitech\'s maps name, and the frame table holds each once', () => {
  // Runs without a lab, because a fresh clone should still be told if a drawing loses a code. 36 and 40
  // is section 145's completeness closure: Logitech's maps for the calibration setup name exactly these,
  // with none left over in either direction, `tests/logitech/test_host_client.py`.
  for (const [, drawing, , named] of CALIBRATIONS) {
    const scans = drawnScans(drawing, NAMED_BY_LOGITECH);
    assert.equal(scans.size, named, drawing);
    for (const button of scans.values()) assert.ok(FRAMES[button], `${drawing}: ${button} has no frames`);
  }
  // Every row of the frame table is some drawing's, so the table cannot carry a button nothing names.
  const used = new Set(CALIBRATIONS.flatMap(([, d]) => [...drawnScans(d, NAMED_BY_LOGITECH).values()]));
  assert.deepEqual(Object.keys(FRAMES).filter((b) => !used.has(b)), []);
});

test(
  'every scan a drawing names through Logitech\'s maps sends the frames its button sends',
  skipUnless('calibration_one', 'calibration_h600'),
  () => {
    for (const [name, drawing, buttons] of CALIBRATIONS) {
      const c = load(name)!;
      const scans = drawnScans(drawing, NAMED_BY_LOGITECH);
      assert.ok(scans.size < buttons, 'the drawings are partial and must not claim otherwise');
      const sends = sendsPerScan(c);
      for (const [scan, button] of scans) {
        const actual = sends.get(scan);
        assert.ok(actual, `${drawing} scan ${scan} sends nothing in ${name}`);
        assert.deepEqual([...actual].sort(), [...FRAMES[button]!].sort(), `${drawing} scan ${scan} (${button})`);
      }
    }
  },
);

test('one frame table serves both models, and they differ by the four teletext keys', () => {
  // Two configurations, two architectures, one specification: the same command is stored by two different
  // generator runs and decodes to the same frame, which the test above checks against one table for both.
  // What is left to say is which buttons each has, and the difference is hardware.
  const one = new Set(drawnScans('one', NAMED_BY_LOGITECH).values());
  const h600 = new Set(drawnScans('h600', NAMED_BY_LOGITECH).values());
  assert.deepEqual([...one].filter((k) => !h600.has(k)), []);
  assert.deepEqual([...h600].filter((k) => !one.has(k)).sort(), ['Blue', 'Green', 'Red', 'Yellow']);
});

test('no arithmetic on a scan code gives the keypad geometry', () => {
  // The negative that keeps `reference/silhouettes/` honest. Section 48 derived the electrical column
  // on arch 14 as `(scan - 1) mod 4`; if a matrix row were a row of keys, the three digits of a row
  // would share one. They do not, under any divisor, in either direction, so a scan code carries no
  // position and the drawings are the only route from a code to a place on the face. It reads the
  // Harmony 600's digits off its drawing, so it needs no lab.
  const digit = new Map<number, number>();
  for (const [scan, button] of drawnScans('h600', NAMED_BY_LOGITECH)) {
    const m = /^Number(\d)$/.exec(button);
    if (m) digit.set(Number(m[1]), scan);
  }
  assert.equal(digit.size, 10, 'all ten digits are named');
  const keypadRows = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  for (let m = 2; m < 20; m += 1) {
    for (const offset of [0, 1]) {
      for (const [rowOf, colOf] of [
        [(s: number) => Math.floor((s - offset) / m), (s: number) => (s - offset) % m],
        [(s: number) => (s - offset) % m, (s: number) => Math.floor((s - offset) / m)],
      ] as const) {
        const works = keypadRows.every((r) => {
          const scans = r.map((d) => digit.get(d)!);
          return new Set(scans.map(rowOf)).size === 1 && new Set(scans.map(colOf)).size === 3;
        });
        assert.ok(!works, `divisor ${m} offset ${offset} unexpectedly gives the geometry`);
      }
    }
  }
});

test(
  'the four arrow keys per remote send one command per pair, so only the device maps could decide them',
  skipUnless('calibration_one', 'calibration_h600'),
  () => {
    // The two kinds of unnamed key this used to tell apart: a key the configurations never bind is
    // unreachable, and these four were bound and still not assignable, because two scans faced two buttons
    // carrying one command. An earlier revision said everything unnamed was unbound, which was false for
    // exactly these. The devices' own maps decided them since, section 323 on the Harmony 600 and section
    // 398 on the Harmony One, and this is the record of why that route was needed: each pair is bound,
    // and its two members send exactly the same frames in the configuration.
    const PAIRS: readonly [string, readonly [string, string][]][] = [
      ['calibration_one', [['DirectionUp', 'UpArrow'], ['DirectionDown', 'DownArrow']]],
      ['calibration_h600', [['DirectionUp', 'UpArrow'], ['DirectionDown', 'DownArrow']]],
    ];
    for (const [name, pairs] of PAIRS) {
      const drawing = CALIBRATION_DRAWINGS[name]!;
      const scanOf = new Map(drawnKeys(drawing).filter((k) => k.scan !== undefined).map((k) => [k.name, k]));
      const sends = sendsPerScan(load(name)!);
      for (const pair of pairs) {
        const [a, b] = pair.map((n) => scanOf.get(n)!);
        for (const key of [a!, b!]) {
          assert.ok(key.scanFrom === 323 || key.scanFrom === 398, `${drawing} ${key.name} is a device map decision`);
          assert.ok(sends.has(key.scan!), `${drawing} ${key.name}, scan ${key.scan}, sends nothing`);
        }
        assert.deepEqual([...sends.get(a!.scan!)!].sort(), [...sends.get(b!.scan!)!].sort(),
          `${drawing} ${pair.join(' and ')} send different frames, so the activities alone could tell them apart`);
      }
    }
  },
);

test('a bit space of 4505 reads now, and the 4480 that is not a bit still does not', () => {
  // **The counterexample the threshold's own docstring predicted, and it is fixed**, sections 161 and
  // 163. `JerroldO1 16 Bit`, the Motorola cable box, carries a set bit as a space of 4505 microseconds,
  // which the old 4000 threshold read as the end of the frame, so every record of it read as nothing.
  // The threshold is 8000 now and the control is the other test in this file: 45 records of three arch 8
  // (Harmony 880) configs carry a **mid frame gap** of 4480, twenty five microseconds below this, and
  // they are refused by `oneFlatLength` rather than by any constant, because their marks take two
  // lengths where a Jerrold record's are 495 throughout.
  const train = (long: number): Pulse[] => {
    const out: Pulse[] = [{ mark: true, us: 9000 }, { mark: false, us: 4520 }];
    // The first eight cells of a real record, 0x5006 style: a set bit is the long space.
    for (const bit of [1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0]) {
      out.push({ mark: true, us: 495 });
      out.push({ mark: false, us: bit ? long : 2250 });
    }
    // **The mark that closes the frame, and it is load bearing since 24 August 2026.** The reader
    // merges adjacent durations of one kind, section 164, so a last bit space that runs straight into
    // the inter frame silence is one interval and the last bit is gone. Every framed record in the
    // corpus carries this mark, which is what makes the merge cost 45 records rather than thousands:
    // its absence here was an artefact of the train being written by hand.
    out.push({ mark: true, us: 495 });
    out.push({ mark: false, us: 19636 });
    return out;
  };
  const jerrold = framesOfPulses(train(4505), 1);
  assert.equal(jerrold.length, 1, 'a 4505 us space is a bit, not the end of the frame');
  assert.equal(jerrold[0]?.bits, 16);
  assert.equal(jerrold[0]?.value, 0b1000111000000110n);
  assert.equal(jerrold[0]?.carries, 'space');
  // Still bounded, and this is the assertion that says the threshold is a threshold: past 8000 a
  // duration is a gap again, so the same train with a 9000 space reads as nothing.
  assert.deepEqual(framesOfPulses(train(9000), 1), []);
  // And the shape rule bites regardless of length: give the marks two lengths, which is what a biphase
  // record has, and the frame is refused however short its spaces are.
  const biphaseLike = train(4505).map((one, i) => one.mark && i > 3 && i % 6 === 0
    ? { mark: true, us: 990 } : one);
  assert.deepEqual(framesOfPulses(biphaseLike, 1), []);
});

test('the two gap thresholds are tuned, and these are the margins they are tuned to',
  skipWithoutLab(), () => {
  // The docstring on `GAP_US` and `TRAILING_GAP_US` said the corpus leaves "three orders of magnitude
  // of room" and that the thresholds "are not tuned". It compared a bit against the 32767 terminator,
  // which is not what either constant separates a bit from. These are the numbers that matter, and
  // pinning them is what turns a habit into a decision: widening either constant now has to explain
  // itself against a measurement.
  let largestBit = 0;
  let largestBitRecords = 0;
  let smallestGap = Infinity;
  let framed = 0;
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      for (const address of group.addresses) {
        if (irClass(c, address) !== IR_CLASS_STREAM) continue;
        const readings = irFrames(c, address, 1);
        if (readings.length !== 1) continue;
        framed += 1;
        const frame = readings[0] as { long: number };
        if (frame.long > largestBit) { largestBit = frame.long; largestBitRecords = 0; }
        if (frame.long === largestBit) largestBitRecords += 1;
        const first = irHeaderPointers(c, address)[0];
        const words = first === undefined ? undefined : irBlockWords(c, first);
        if (words === undefined) continue;
        for (const word of words) {
          const us = word & IR_PULSE_MAX;
          if (us >= 2000 && us < smallestGap) smallestGap = us;
        }
      }
    }
  }
  // The same 3502 the closure test above counts, which says every class 5 record already reads as
  // none: the class gate changes the population by zero, and that is worth knowing rather than
  // assuming, since `irRepeatPeriod` needed exactly this gate and did not have it.
  assert.equal(framed, 3502, `${framed} records read as a frame under exactly one convention`);
  // 1850 against a threshold of 2000 is 7.5% of room, not three orders of magnitude, and the gap
  // above it starts at 2230, so the constant sits inside a 380 us window with traffic on both sides.
  assert.equal(largestBit, 1850, 'the largest duration a frame consumes as a bit');
  assert.equal(largestBitRecords, 22, 'how many records reach it');
  assert.equal(smallestGap, 2230, 'the smallest duration at or above the trailing threshold');
  assert.ok(largestBit < 2000 && smallestGap > 2000, 'the threshold separates the two populations');
});

test('how many pointer groups a record declares, per architecture', skipWithoutLab(), () => {
  // Four comments in `ir.ts` said this is 1 on arch 9 (Harmony 525) as well as on arch 12 (Harmony
  // One) and arch 14 (Harmony 600 and 700), and one of them was on the constant a caller reaches for
  // when sizing a header. `reference/config-format/infrared-records.md` had said the opposite for weeks and the code was
  // right the whole time, which is the worst combination: nothing failed, and the comment is what a
  // reader trusts.
  //
  // Asserted as the whole distribution rather than as a count of the exceptions, because "2 in 37
  // records" is a claim about one contributor's four configs and the two arch 8 (Harmony 880) configs
  // contributed later have none, section 134.
  const byArch = new Map<number, Map<number, number>>();
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    const counts = byArch.get(c.architecture as number) ?? new Map<number, number>();
    for (const group of irGroups(c) ?? []) {
      for (const address of group.addresses) {
        const declared = irGroupCount(c, address) ?? -1;
        counts.set(declared, (counts.get(declared) ?? 0) + 1);
      }
    }
    byArch.set(c.architecture as number, counts);
  }
  const shape = [...byArch]
    .sort((a, b) => a[0] - b[0])
    .map(([arch, counts]) => [arch, [...counts].sort((a, b) => a[0] - b[0])] as const);
  assert.deepEqual(shape, [
    [8, [[1, 2159], [2, 148]]],
    [9, [[1, 139], [2, 168]]],
    [12, [[1, 888]]],
    [14, [[1, 1128]]],
  ]);
});


/**
 * A record's first block as pulses, from its first mark, which is what both directions work on.
 *
 * The tests below all need the same three things at once, the train, the frame and the timings, and
 * writing that out five times is five places for the leading gap to be trimmed differently.
 */
function framedRecord(c: ReturnType<typeof parse>, record: number):
  { train: readonly Pulse[]; frame: ReturnType<typeof framesOfPulses>[number]; timings: FrameTimings }
  | undefined {
  const first = irHeaderPointers(c, record)[0];
  if (!first) return undefined;
  const words = irBlockWords(c, first);
  if (!words) return undefined;
  const train = fromFirstMark(words.map((word) =>
    ({ mark: (word & IR_PULSE_MARK) !== 0, us: word & IR_PULSE_MAX })));
  const readings = framesOfPulses(train);
  if (readings.length !== 1) return undefined;
  const frame = readings[0]!;
  const timings = timingsOfFrame(train, frame);
  return timings === undefined ? undefined : { train, frame, timings };
}

const alike = (a: readonly Pulse[], b: readonly Pulse[]): boolean =>
  a.length === b.length && a.every((p, i) => b[i]!.mark === p.mark && b[i]!.us === p.us);

test('every frame in the corpus rebuilds from five durations read off its own record',
  skipWithoutLab(), () => {
  // **Section 152, and the claim is that the frame half of a duration block is redundant.** A record
  // states its header pair, the flat half of every mark and space pair, and the two lengths the carried
  // half takes; with the bits, that is the whole frame back, byte for byte. Nothing here knows what a
  // Panasonic or an NEC frame looks like.
  //
  // Why it matters beyond tidiness: Logitech's own catalogue states a protocol family and a frame value
  // and no durations at all, so turning one of its commands into something a remote can send needs the
  // timings from somewhere. This says where: any record of the same family that a configuration already
  // holds.
  //
  // Three counts and not one, because each can fail differently. `framed` is the decoder's population,
  // `split` is how many of those state timings that separate into a flat half and two carried lengths,
  // and `rebuilt` is how many come back identical. Equality between the second and the third is the
  // finding; equality between the first and the second is what stops a refusal being counted as a pass.
  const per: Record<string, { framed: number; split: number; rebuilt: number }> = {};
  let records = 0;
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    const counts = { framed: 0, split: 0, rebuilt: 0 };
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        records += 1;
        if (framesOfPulses(fromFirstMark((irBlockWords(c, irHeaderPointers(c, record)[0] ?? 0) ?? [])
          .map((w) => ({ mark: (w & IR_PULSE_MARK) !== 0, us: w & IR_PULSE_MAX })))).length === 1) {
          counts.framed += 1;
        }
        const one = framedRecord(c, record);
        if (one === undefined) continue;
        counts.split += 1;
        const built = pulsesOfFrame(one.timings, one.frame.bits, one.frame.value);
        if (alike(built, one.train.slice(0, built.length))) counts.rebuilt += 1;
      }
    }
    per[name] = counts;
  }
  // Per container rather than a total, because a total hides one architecture sitting at zero, which is
  // the shape section 148 found in the renderer's own completeness claim.
  assert.deepEqual(per, {
    one_config: { framed: 270, split: 270, rebuilt: 270 },
    one_config_unprogrammed: { framed: 97, split: 97, rebuilt: 97 },
    h600_config: { framed: 134, split: 134, rebuilt: 134 },
    h700_config: { framed: 346, split: 346, rebuilt: 346 },
    h700_config_2: { framed: 346, split: 346, rebuilt: 346 },
    // Arch 9 (Harmony 525) stores class 5 records, which carry no duration stream at the record at all,
    // section 82. Zero is the right answer and it is asserted rather than skipped.
    h525_config: { framed: 0, split: 0, rebuilt: 0 },
    h525_config_2: { framed: 0, split: 0, rebuilt: 0 },
    arch8_config_a: { framed: 71, split: 71, rebuilt: 71 },
    // 15 fewer in each of these three than before 24 August 2026, which is the whole cost of merging
    // adjacent durations of one kind, section 164.
    arch8_config_b: { framed: 218, split: 218, rebuilt: 218 },
    arch8_config_c: { framed: 275, split: 275, rebuilt: 275 },
    arch8_config_d: { framed: 283, split: 283, rebuilt: 283 },
    arch8_config_880: { framed: 298, split: 298, rebuilt: 298 },
    arch8_config_885: { framed: 460, split: 460, rebuilt: 460 },
    one_spare_before_sync: { framed: 97, split: 97, rebuilt: 97 },
    one_spare_after_sync: { framed: 125, split: 125, rebuilt: 125 },
    calibration_one: { framed: 241, split: 241, rebuilt: 241 },
    calibration_h600: { framed: 241, split: 241, rebuilt: 241 },
  });
  assert.equal(records, 4630, 'the same population the partition above is over');
});

test('a pulse width frame\'s last space is a trailing gap and not a bit cell', skipWithoutLab(), () => {
  // **The correction that took the count from 3347 to 3547.** Reading the last space as another cell of
  // the flat half made 200 records look as though their timings did not split: the half that is supposed
  // to be one length had two values, and the second was always the last one. All 200 are pulse width,
  // where the bit is in the mark and the frame ends on a space that no bit occupies.
  //
  // So it is one number more for that convention rather than a defect, and it is asserted here as a
  // property of the population rather than as a note: every mark carrier in the corpus has a closing
  // space, every space carrier has none, and the closing space differs from the flat half in all of them.
  let mark = 0;
  let space = 0;
  const widths = new Map<number, number>();
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        const one = framedRecord(c, record);
        if (one === undefined) continue;
        if (one.timings.carries === 'space') {
          assert.equal(one.timings.closing, undefined, `${name} 0x${record.toString(16)}`);
          space += 1;
          continue;
        }
        mark += 1;
        assert.notEqual(one.timings.closing, undefined);
        assert.notEqual(one.timings.closing, one.timings.flat,
          'a closing space equal to the flat half would mean the correction was unnecessary');
        widths.set(one.frame.bits, (widths.get(one.frame.bits) ?? 0) + 1);
      }
    }
  }
  // The space carriers are 45 fewer since the reader merges adjacent durations, section 164, and the
  // mark carriers do not move: all 45 are arch 8 (Harmony 880) records whose bit is in the space.
  assert.deepEqual({ mark, space }, { mark: 200, space: 3302 });
  // The two protocol widths, and where they are. Both configurations Logitech compiled to our own
  // specification drive the same equipment, which is why the population is theirs alone: no contributed
  // configuration here holds a pulse width record that reads under one convention.
  assert.deepEqual([...widths].sort((a, b) => a[0] - b[0]), [[12, 112], [15, 88]]);
  // And the negative: refusing to build one without that number, rather than falling back on the flat
  // half, which would emit a frame no remote in this corpus has ever stored.
  assert.throws(() => pulsesOfFrame(
    { header: [2400, 600], flat: 600, zero: 600, one: 1200, carries: 'mark' }, 12, 0x910n));
});

test('a rebuilt frame is sensitive to every number it was built from', skipWithoutLab(), () => {
  // A rebuild that cannot fail is not a check. Each of the five durations is moved by one microsecond
  // and each bit of the value is flipped, on one real record per container, and every one of those has
  // to stop matching. One microsecond because the frame is stored in whole microseconds, so it is the
  // smallest change the format can express and therefore the sharpest control.
  let containers = 0;
  let nudges = 0;
  let flips = 0;
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    let done = false;
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        if (done) break;
        const one = framedRecord(c, record);
        if (one === undefined) continue;
        done = true;
        containers += 1;
        const { train, frame, timings } = one;
        const right = pulsesOfFrame(timings, frame.bits, frame.value);
        const head = train.slice(0, right.length);
        assert.ok(alike(right, head));
        const nudged: FrameTimings[] = [
          { ...timings, header: [timings.header[0] + 1, timings.header[1]] },
          { ...timings, header: [timings.header[0], timings.header[1] + 1] },
          { ...timings, flat: timings.flat + 1 },
          { ...timings, zero: timings.zero + 1 },
          { ...timings, one: timings.one + 1 },
        ];
        for (const [i, t] of nudged.entries()) {
          assert.equal(alike(pulsesOfFrame(t, frame.bits, frame.value), head), false,
            `${name} timing ${i} moved by one microsecond and the frame still matched`);
          nudges += 1;
        }
        for (let bit = 0; bit < frame.bits; bit += 1) {
          const flipped = frame.value ^ (1n << BigInt(bit));
          assert.equal(alike(pulsesOfFrame(timings, frame.bits, flipped), head), false,
            `${name} bit ${bit} flipped and the frame still matched`);
          flips += 1;
        }
      }
    }
  }
  // Fifteen of the seventeen containers hold a framed record, the two arch 9 ones (Harmony 525) do not,
  // and each of the fifteen contributes five timing nudges. The flips are the bit widths of those
  // fifteen records added up, so all three are stated: a container dropping quietly out of the loop
  // shows up here rather than in a share.
  assert.deepEqual({ containers, nudges, flips }, { containers: 15, nudges: 75, flips: 524 });
});

test('what a frame does not determine is everything after it', skipWithoutLab(), () => {
  // **The boundary, asserted so that nobody reads the rebuild above as a whole block.** A record's block
  // holds its frame over and over, and what separates and follows the copies does not follow from the
  // bits: it is a closing mark, a gap, sometimes the protocol's own short repeat frame, and a silence
  // built out of 32767 microsecond spaces.
  //
  // Two halves. The repeat count is a small discrete set and the gap between consecutive copies is byte
  // identical every time, which is structure worth having. The tail is 140 distinct shapes over 3502
  // records, which is why `pulsesOfFrame` stops at the frame: a writer copies the rest from a record
  // that already has one, and an editor that changes a repeat rate edits that gap, section 127.
  const repeats = new Map<number, number>();
  const tails = new Set<string>();
  let oneGap = 0;
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        const one = framedRecord(c, record);
        if (one === undefined) continue;
        const { train, frame, timings } = one;
        const built = pulsesOfFrame(timings, frame.bits, frame.value);
        let cursor = built.length;
        let seen = 1;
        const gaps = new Set<string>();
        for (;;) {
          let next = cursor;
          while (next < train.length && !alike(built, train.slice(next, next + built.length))) next += 1;
          if (next >= train.length) break;
          gaps.add(train.slice(cursor, next).map((p) => `${p.mark ? '+' : '-'}${p.us}`).join(' '));
          seen += 1;
          cursor = next + built.length;
        }
        if (gaps.size <= 1) oneGap += 1;
        repeats.set(seen, (repeats.get(seen) ?? 0) + 1);
        tails.add(train.slice(cursor).map((p) => `${p.mark ? '+' : '-'}${p.us}`).join(' '));
      }
    }
  }
  assert.equal(oneGap, 3502, 'one gap separates every copy of a frame, in every record');
  assert.deepEqual([...repeats].sort((a, b) => a[0] - b[0]),
    [[1, 2188], [3, 1305], [7, 4], [11, 1], [30, 4]]);
  // Stated exactly, and it is the number that would move if somebody found the rule. A bound under it
  // would read as "the tail is complicated" and say nothing about how complicated.
  //
  // It was 151 until 24 August 2026 and lost eleven shapes with the 45 records the merge costs, section
  // 164. Counted over the **stored** words rather than over merged intervals, deliberately: a tail is
  // what a writer has to copy out of a record, and what it copies is words.
  assert.equal(tails.size, 140);
});

test('the timings belong to the device rather than to the command', skipWithoutLab(), () => {
  // The half of section 152 the application needs. If every code of one appliance shares one set of
  // timings, then a code Logitech states as a bare number can be written using the timings of any other
  // code of that appliance. 52 of 58 device groups in the corpus do; six carry two sets, which is why
  // the number is stated rather than the claim being made universal.
  let groups = 0;
  let single = 0;
  for (const name of CONTAINERS) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      const sets = new Set<string>();
      for (const record of group.addresses) {
        const one = framedRecord(c, record);
        if (one === undefined) continue;
        const t = one.timings;
        sets.add(`${t.header[0]}/${t.header[1]}/${t.flat}/${t.zero}/${t.one}/${t.carries}`);
      }
      if (sets.size === 0) continue;
      groups += 1;
      if (sets.size === 1) single += 1;
    }
  }
  // Three device groups fewer than before 24 August 2026, one in each of three arch 8 (Harmony 880)
  // configs, because merging took every framed record of those groups away at once, section 164.
  assert.deepEqual({ groups, single }, { groups: 55, single: 49 });
});

test('a biphase code reads as half cells, and a pulse distance one does not', () => {
  // **A biphase frame has one duration and the bit is in which half of the cell carries it**, section
  // 162, so there is no constant half and no two carried lengths to split. This is `Magnavox 13 Bit` as
  // Logitech's own compiler emits it: an 880 mark of lead in, then thirteen cells of 880 and 900.
  const lead = [{ mark: true, us: 880 }];
  const timings = { mark: 880, space: 900, lead, setIsMark: true };
  const value = 0x07FFn;
  const built = pulsesOfBiphaseFrame(timings, 13, value);
  assert.equal(built.length, 1 + 2 * 13, 'the lead in plus one word per half cell');
  // Unmerged, which is what a record stores: two adjacent halves of one kind are two words.
  assert.deepEqual(built.slice(1, 5).map((one) => one.us), [900, 880, 900, 880]);

  // And it comes back. The alignment is not derivable, so the reader offers one per parity and the
  // caller picks by what a catalogue states; the reading that carries this number is the 13 bit one.
  const readings = biphaseFrames(built);
  const found = readings.find((one) => one.bits === 13);
  assert.ok(found !== undefined, 'no thirteen bit reading among ' + readings.length);
  assert.equal(found.value, value);
  assert.equal(found.base, 880);
  assert.equal(found.skipped, 1, 'the lead in is one half cell');
  // The durations come back too, which is the encoder and the decoder agreeing on one field.
  assert.deepEqual(timingsOfBiphase(built, found.skipped, 13, true), timings);

  // **The negative, and it is the one that matters**: a pulse distance frame is not biphase, because its
  // carried half is three or four times its flat half and its lead in is ten or twenty, so the intervals
  // are not whole multiples of one cell. Without this the reader would answer for every record it saw.
  const nec = pulsesOfFrame(
    { header: [8990, 4490], flat: 568, zero: 552, one: 1662, carries: 'space' }, 32, 0x20DF08F7n);
  assert.deepEqual(biphaseFrames(nec), []);
});

test('the biphase reading lands on the number Logitech named, in a contributed config',
  skipUnless('arch8_config_a'), () => {
  // **The known answer check, section 162.** The alignment, the polarity and the width were worked out
  // on a configuration Logitech's compiler produced for appliances chosen here. This record is in a
  // contributed arch 8 (Harmony 880) config from somebody else's household, and the number below is
  // what Logitech's own analyser answered when asked what it is: `G:Microsoft 30 Bit:()(0x3FF07BE5)():3`.
  // Nothing about it was used to derive the reading.
  const c = parse(require_('arch8_config_a'));
  const record = 0x241a8;
  const first = irHeaderPointers(c, record)[0];
  assert.ok(first !== undefined);
  const words = irBlockWords(c, first);
  assert.ok(words !== undefined);
  const train = fromFirstMark(words
    .filter((word) => (word & IR_PULSE_MAX) !== 0)
    .map((word) => ({ mark: (word & IR_PULSE_MARK) !== 0, us: word & IR_PULSE_MAX })));
  // The pulse distance decoder reads this record under **no** convention, which is section 163's change:
  // it used to fit both, and requiring a constant non carrying half refuses it for the reason that is
  // actually true of it, that a biphase code has two lengths in **both** halves.
  assert.deepEqual(framesOfPulses(train), [], 'a biphase record is not a pulse distance frame');
  // RC-6 is the other way up: a set bit is the space first. The reading is 32 bits of run and the
  // catalogue states 30, so the two leading bits are lead in.
  const reading = biphaseFrames(train).find((one) => one.bits >= 30);
  assert.ok(reading !== undefined);
  const mask = (1n << 30n) - 1n;
  assert.equal((reading.value & mask) ^ mask, 0x3FF07BE5n, 'their analyser named this number');
  // And the durations rebuild the record's own pulses, which is what makes the family writable.
  const t = timingsOfBiphase(train, reading.skipped + 2 * (reading.bits - 30), 30, false);
  assert.ok(t !== undefined);
  const back = pulsesOfBiphaseFrame(t, 30, 0x3FF07BE5n);
  assert.deepEqual(back.map((one) => [one.mark, one.us]),
                   train.slice(0, back.length).map((one) => [one.mark, one.us]));
});

test('a code whose bits are all the same cannot be read blind, and its family reads it',
  skipUnless('h600_config', 'h700_config'), () => {
  // **The guard that refuses this record is the right guard**, section 162. Under the wrong carrier
  // convention every duration a reader measures is the constant half of the pair, so `SPLIT_RATIO`
  // refuses a train with one carried length. A code of 24 zero bits genuinely has one carried length,
  // so it is refused for a correct reason and no blind decoder can do better.
  //
  // What reads it is the family. Logitech's analyser names these records `Logitech 24 Bit` and states
  // `0x000000`, and the entry for that family was measured off a PS3 in a configuration their compiler
  // produced for appliances chosen here. Emitting their number under those durations reproduces four
  // records in four other configs, on televisions, byte for byte.
  const entry = statedProtocol('Logitech 24 Bit');
  assert.ok(entry !== undefined);
  const t = timingsOf(entry);
  assert.ok(t !== undefined);
  for (const [name, record] of [['h600_config', 0x3c60b], ['h700_config', 0x384ca]] as const) {
    const c = parse(require_(name));
    const first = irHeaderPointers(c, record)[0];
    assert.ok(first !== undefined);
    const words = irBlockWords(c, first);
    assert.ok(words !== undefined);
    const train = fromFirstMark(words
      .filter((word) => (word & IR_PULSE_MAX) !== 0)
      .map((word) => ({ mark: (word & IR_PULSE_MARK) !== 0, us: word & IR_PULSE_MAX })));
    assert.deepEqual(framesOfPulses(train), [], `${name} should read as nothing blind`);
    const built = pulsesOfFrame(t, 24, 0n);
    assert.deepEqual(built.map((one) => [one.mark, one.us]),
                     train.slice(0, built.length).map((one) => [one.mark, one.us]), name);
    // **The control, and it is what makes these records evidence rather than arithmetic.** The polarity
    // of this family was derived in section 161 from the catalogue stating the complement of what our
    // decoder reads. Here the same number under the opposite polarity puts a 500 where the record has a
    // 1000, so these four records test the polarity independently of how it was found.
    const flipped = pulsesOfFrame({ ...t, zero: t.one, one: t.zero }, 24, 0n);
    assert.notEqual(flipped[3]?.us, train[3]?.us);
  }
});

test('the three records their analyser calls Makita are Sharp codes on a Denon receiver',
  skipUnless('one_config', 'one_spare_after_sync'), () => {
  // **Their analyser named the wrong family and the wrong width**, section 162, and this is the case
  // where an independent answer exists. Each record reads as fifteen bits with no lead in, its own
  // durations are byte identical to the `Sharp 15 Bit 2` entry their own **compiler** emitted for two
  // Denon receivers, and the group holding it is the config's Denon. Their analyser answers
  // `Makita 10 Bit` and states bits 1 to 10 of the fifteen.
  const entry = statedProtocol('Sharp 15 Bit 2');
  assert.ok(entry !== undefined);
  const want = timingsOf(entry);
  assert.ok(want !== undefined);
  for (const [name, record, stated] of [['one_config', 0x44179, 0x227n],
                                        ['one_spare_after_sync', 0x43961, 0x217n]] as const) {
    const c = parse(require_(name));
    const first = irHeaderPointers(c, record)[0];
    assert.ok(first !== undefined);
    const words = irBlockWords(c, first);
    assert.ok(words !== undefined);
    const train = fromFirstMark(words
      .filter((word) => (word & IR_PULSE_MAX) !== 0)
      .map((word) => ({ mark: (word & IR_PULSE_MARK) !== 0, us: word & IR_PULSE_MAX })));
    const frame = framesOfPulses(train, 0).find((one) => one.bits === 15);
    assert.ok(frame !== undefined, `${name} does not read as fifteen bits`);
    assert.deepEqual(timingsOfFrame(train, frame, 0), want, `${name} has other durations`);
    // Their ten bits are ours with the first dropped and the last four cut, which is the claim.
    assert.equal((frame.value >> 4n) & 0x3FFn, stated, `${name} against their number`);
    // And the frame rebuilds from the entry, so the family is not an inference from a name.
    const back = pulsesOfFrame(want, 15, frame.value);
    assert.deepEqual(back.map((one) => [one.mark, one.us]),
                     train.slice(0, back.length).map((one) => [one.mark, one.us]), name);
  }
});

test('a flat half of 433 and 434 is one length, and Logitech names the ten codes it unlocks',
  skipUnless('compiled_protocols'), () => {
  // **The rule was exact equality and Logitech's own generator does not emit that**, section 165. A
  // pulse distance frame has one constant half by definition, and the reader took "constant" to mean
  // byte identical, so ten records of the configuration their compiler produced read as nothing at all:
  // six Denon codes whose marks alternate between 433 and 434, a JVC pair at 409 and 410, and two
  // Pioneer codes whose mark is 560 before a short space and 594 before a long one.
  //
  // The rule is now that the flat half must not **split**, by the same ratio the carried half has to
  // split by, and the margin is measured: over the corpus and this sample the widest flat spread this
  // admits is 6.1% and the narrowest it still refuses is 100%, which is a biphase code's two halves in
  // a two to one ratio. Nothing lies between 1.061 and 2.0 and the threshold is 1.4.
  //
  // **The numbers are Logitech's, from their own analyser**, asked on 24 August 2026 and recorded in
  // `../lab/reads/20260824-merge/compiled-unread.json`. Nine of the ten land exactly; the tenth is a
  // `Panasonic 16 Bit` code where their number is the complement of ours, which is the same per family
  // polarity convention `Logitech 24 Bit` has and which the rhythm table already carries. The two
  // records this still refuses are 16 zero bits of `JerroldO1 16 Bit`, and their analyser refuses both.
  const c = parse(payloadOf(require_('compiled_protocols'), 'compiled_protocols'));
  const WANT: readonly (readonly [number, number, bigint, boolean])[] = [
    [0x43679, 32, 0x15EA9867n, false],
    [0x46814, 32, 0x15EA9867n, false],
    [0x857eb, 48, 0xC080442AFC92n, false],
    [0x9aca9, 48, 0x2A4C02878005n, false],
    [0x9bbf3, 48, 0x2A4C028D800Fn, false],
    [0xa403a, 48, 0x2A4C028B8009n, false],
    [0xa4df2, 48, 0x2A4C028F800Dn, false],
    [0xa58d1, 48, 0x2A4C02838001n, false],
    [0xc8fc6, 48, 0x2A4C028E34B8n, false],
    // The complement case, marked rather than quietly compared the other way up.
    [0x8510b, 16, 0x3AF7n, true],
  ];
  let landed = 0;
  for (const [record, bits, stated, inverted] of WANT) {
    const first = irHeaderPointers(c, record)[0];
    assert.ok(first !== undefined, `0x${record.toString(16)} has no block`);
    const words = irBlockWords(c, first);
    assert.ok(words !== undefined);
    const train = fromFirstMark(pulsesOfWords(words));
    // The headerless convention is tried too, because the Panasonic code has no lead in and its
    // sixteenth bit is the one a skipped header pair eats.
    const readings = [...framesOfPulses(train), ...framesOfPulses(train, 0)];
    const mask = (1n << BigInt(bits)) - 1n;
    const want = inverted ? stated ^ mask : stated;
    const found = readings.find((one) => one.bits === bits && one.value === want);
    assert.ok(found !== undefined,
      `0x${record.toString(16)} read [${readings.map(frameKey)}], wanted ${bits}:${want.toString(16)}`);
    landed += 1;
  }
  assert.equal(landed, 10);
  // **The two it still refuses, which is the control.** Every carried duration of these is 2250, so
  // there is nothing to split and no blind reader can do better; the family's own rhythm reads them.
  for (const record of [0xb93c7, 0xb998b]) {
    const words = irBlockWords(c, irHeaderPointers(c, record)[0] ?? 0);
    assert.ok(words !== undefined);
    const train = fromFirstMark(pulsesOfWords(words));
    assert.deepEqual([...framesOfPulses(train), ...framesOfPulses(train, 0)], [],
      `0x${record.toString(16)} has one carried length`);
  }
  // And the negative that pins the threshold: a flat half that splits by two is biphase and stays
  // refused, whatever its lengths are.
  const cell = (mark: number, space: number) => [{ mark: true, us: mark }, { mark: false, us: space }];
  const biphaseLike = [...cell(433, 426), ...Array.from({ length: 12 }, (_, i) =>
    i % 2 === 0 ? cell(433, 1267) : cell(866, 426)).flat(), { mark: false, us: 20_000 }];
  assert.deepEqual(framesOfPulses(biphaseLike, 0), [], 'a flat half of 433 and 866 is two lengths');
});

/**
 * A Samsung shaped train, from the durations one of its records really carries.
 *
 * Header 4500/4480, marks of 495, a clear bit as a 500 space and a set bit as 1495, a 4495 separator
 * between the two frames and a 57501 closing silence. The space carries the bit here, which is what
 * makes the separator dangerous: kept, it reads as one more bit cell.
 */
function samsungTrain(first: bigint, firstBits: number, second: bigint, secondBits: number): Pulse[] {
  const cells = (value: bigint, bits: number) => Array.from({ length: bits }, (_, at) => {
    const set = (value >> BigInt(bits - 1 - at)) & 1n;
    return [{ mark: true, us: 495 }, { mark: false, us: set === 1n ? 1495 : 500 }];
  }).flat();
  return [{ mark: true, us: 4500 }, { mark: false, us: 4480 }, ...cells(first, firstBits),
          { mark: false, us: 4495 }, { mark: true, us: 4500 }, { mark: false, us: 4480 },
          ...cells(second, secondBits), { mark: false, us: 57_501 }];
}

test('a record holding two frames reads as both, and the separator is not a bit', () => {
  // **The case ten of Logitech's families were unanswered for.** Their catalogue states two values for
  // one Samsung command, `16:400` and a 20 bit number, and a reader that takes one frame from the start
  // of the train reads neither: it spans both halves and lands on a number nothing states.
  const train = samsungTrain(0x400n, 16, 0xED02Fn, 20);
  // What today's reader makes of it is worse than nothing: `17:3`, a number no catalogue states, from
  // treating the separator as one more bit cell. A refusal would at least be visible.
  assert.deepEqual(framesOfPulses(train).map(frameKey), ['17:3']);
  const both = framesOfSegments(train).map(frameKey);
  assert.ok(both.includes('16:400'), `read [${both}]`);
  assert.ok(both.includes('20:ed02f'), `read [${both}]`);
  // And the separator is gone rather than counted: keeping it would make the first frame 17 bits.
  assert.ok(!both.includes('17:800'), `read [${both}]`);
});

test('a mark carrying train needs its separator kept, since its last cell is a mark', () => {
  // **The other half of the rule, and it was found by breaking this.** Sony carries the bit in the mark
  // and closes the last cell with a space, so dropping the boundary space leaves that cell unterminated
  // and the whole frame is refused. Both conventions are tried for exactly this reason.
  // Built through `pulsesOfStatedCode`, which is what supplies the closing space: a Sony frame pads to a
  // constant 45 ms period, so the space that terminates its last mark is computed rather than tabled and
  // `pulsesOfFrame` refuses to build one without it.
  const built = pulsesOfStatedCode('Sony 12 Bit', 12, 0x2D1n);
  assert.ok(built !== undefined);
  const train = mergedIntervals([...built, { mark: false, us: 25_000 }]);
  assert.deepEqual(frameSegments(train, false).map((one) => one.at(-1)?.mark), [true],
    'without the boundary the segment ends on a mark');
  // `pulsesOfFrame` refuses to build one, which is the same rule from the other side: a pulse width
  // frame needs the space that closes its last pair, so a segment cut before that space is not a frame.
  // What it reads instead is the lesson: `11:168`, one bit short and a number nothing states, because
  // the last mark has no space to close it and the decoder stops a cell early. A silent wrong answer,
  // which is why both conventions are tried rather than one being chosen.
  assert.deepEqual(framesOfPulses(frameSegments(train, false)[0] as Pulse[]).map(frameKey), ['11:168']);
  assert.ok(framesOfSegments(train).map(frameKey).includes('12:2d1'),
    'so the convention that keeps it is what reads a Sony code');
});

test('the boundary factor is not fitted, and the corpus cannot say so', skipWithoutLab(), () => {
  // **What the corpus can and cannot settle.** On the fifteen user configs, 4, 6 and 9 cut every single
  // record identically, because the multi frame families are in Logitech's catalogue rather than on
  // anybody's shelf here. So this test states that, exactly, and the evidence for the value being right
  // is in the compiled samples and in `../lab/reads/20260824-plan/step3-notes.md` rather than here. A
  // test that quoted the compiled numbers would be quoting a population it does not walk.
  let records = 0;
  let differsAtSix = 0;
  let differsAtNine = 0;
  for (const name of SECTION_32_CONFIGS) {
    const c = parse(require_(name));
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        if (irClass(c, record) !== IR_CLASS_STREAM) continue;
        const first = irHeaderPointers(c, record)[0];
        const words = first === undefined ? undefined : irBlockWords(c, first);
        if (words === undefined) continue;
        const train = mergedIntervals(fromFirstMark(pulsesOfWords(words)));
        records += 1;
        const cut = (factor: number) => frameSegments(train, false, factor).map((one) => one.length).join(',');
        const four = cut(4);
        if (cut(6) !== four) differsAtSix += 1;
        if (cut(9) !== four) differsAtNine += 1;
      }
    }
  }
  // Every stream record with a readable first block, across the fifteen user configs. Larger than the
  // 3502 the partition above counts, because that one counts records a frame was read from.
  assert.equal(records, 3840, 'every stream record of every user config');
  assert.equal(differsAtSix, 0, 'four and six cut every record of the corpus the same way');
  assert.equal(differsAtNine, 0, 'and so does nine, which is why this population cannot choose');
});

test('splitting never loses a frame the old reader found', skipWithoutLab(), () => {
  // The rail on the change. `framesOfSegments` is used where `framesOfPulses` was, so it has to be a
  // superset on every record in the corpus: a value that used to be read and is not any more would be a
  // silent regression in the one thing that names a command.
  let records = 0;
  let gained = 0;
  for (const name of SECTION_32_CONFIGS) {
    const c = parse(require_(name));
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        if (irClass(c, record) !== IR_CLASS_STREAM) continue;
        const first = irHeaderPointers(c, record)[0];
        const words = first === undefined ? undefined : irBlockWords(c, first);
        if (words === undefined) continue;
        const train = mergedIntervals(fromFirstMark(pulsesOfWords(words)));
        records += 1;
        const before = framesOfPulses(train).map(frameKey);
        const after = new Set(framesOfSegments(train).map(frameKey));
        for (const key of before) assert.ok(after.has(key), `${name} 0x${record.toString(16)} lost ${key}`);
        if (after.size > before.length) gained += 1;
      }
    }
  }
  assert.equal(records, 3840);
  // What the corpus gains is small, and that is expected rather than disappointing: these are configs
  // for equipment people own, and the multi frame families are mostly in Logitech's catalogue rather
  // than on anybody's shelf here. The compiled samples are where the rule pays, section 165.
  assert.equal(gained, 224, 'records where a segment carries a number the whole train did not');
});

test('a sectioned frame emits its structural spaces, and refuses a bit they cannot carry', () => {
  // **Section 166: a section's last bit is carried by structure, not by a cell.** Samsung 38 Bit's
  // wire is one header, sixteen ordinary cells, a 4470 space that is section one's final set bit,
  // twenty more cells, and a closing silence that is the final bit of all. The value here is the
  // stated pair of the first record of the compiled sample, concatenated.
  const t: FrameTimings = { header: [4490, 4473], flat: 490, zero: 504, one: 1477, carries: 'space',
    sections: [17, 21], sectionSpace: 4470, closing: 57928 };
  const value = (0x801n << 21n) | 0x1CD12Fn;
  const built = pulsesOfFrame(t, 38, value);
  assert.equal(built.length, 78, 'a header pair and one pair per bit, closing included');
  assert.deepEqual(built.slice(0, 2), [{ mark: true, us: 4490 }, { mark: false, us: 4473 }]);
  // The 17th cell's space is the boundary, and the 38th is the closing: both are set bits.
  assert.deepEqual(built[2 * 17 + 1], { mark: false, us: 4470 }, 'section one ends in the boundary');
  assert.deepEqual(built[77], { mark: false, us: 57928 }, 'section two ends in the closing');
  // An ordinary set bit inside a section is still an ordinary cell.
  assert.deepEqual(built[2 * 6 + 1], { mark: false, us: 1477 }, 'bit six of 0x801 at 17 bits is set');

  // **The refusals, which are the rails.** A section ending in a zero bit has no cell to carry it,
  // because the structural space is what stands where its cell would be: every stated value of the
  // family is odd in both sections, so the other case is refused rather than invented.
  assert.throws(() => pulsesOfFrame(t, 38, (0x800n << 21n) | 0x1CD12Fn), /section 0 ends in a zero/);
  assert.throws(() => pulsesOfFrame(t, 38, (0x801n << 21n) | 0x1CD12En), /section 1 ends in a zero/);
  // A bit count that is not the sections' sum is a caller error, not a truncation.
  assert.throws(() => pulsesOfFrame(t, 37, value), /38 bits, not 37/);
  // And the shape is demanded whole: a sectioned frame without its closing cannot say its last bit.
  const { closing: _, ...noClosing } = t;
  assert.throws(() => pulsesOfFrame(noClosing as FrameTimings, 38, value), /section space and its closing/);
});

test('a long toggle record is emitted whole, word for word, and one bit rule covers three regions', () => {
  // Section 168, Philips Hurd 16 Bit LongToggle: a set bit is the cell whose first half is silence, for
  // the head, the toggle and the data alike. The values are the first record of the compiled sample.
  const t = { leader: [2662, 870] as const, head: { mark: 468, space: 433, bits: 4 }, toggle: 867,
    data: { first: 440, second: 457, bits: 16 }, gap: [32767, 32767, 18866], copies: 3 };
  const built = pulsesOfLongToggle(t, [0x7n, 0x0n, 0xFBFFn]);
  // Per copy: a leader pair, eight head halves, two toggle words, thirty two data halves, three gap
  // words; three copies. Word boundaries are part of the claim, which is why the counts are exact.
  assert.equal(built.length, 3 * (2 + 8 + 2 + 32 + 3));
  assert.deepEqual(built.slice(0, 12).map((p) => `${p.mark ? '+' : '-'}${p.us}`),
    // head 0x7 is 0111: cell one mark first, cells two to four space first, at the head lengths.
    ['+2662', '-870', '+468', '-433', '-433', '+468', '-433', '+468', '-433', '+468', '+867', '-867']);
  // Toggle 0 is mark first, stored merged: one 867 word per double half, not four words of 433.
  assert.deepEqual(built.slice(10, 12), [{ mark: true, us: 867 }, { mark: false, us: 867 }]);
  // A data cell's halves are per position whichever kind each is: set bit 440 space then 457 mark.
  assert.deepEqual(built.slice(12, 14), [{ mark: false, us: 440 }, { mark: true, us: 457 }]);
  // The copies are identical and each ends in the stored gap words, verbatim and unmerged.
  const copy = built.slice(0, 47);
  assert.deepEqual(built.slice(47, 94), copy);
  assert.deepEqual(copy.slice(-3).map((p) => p.us), [32767, 32767, 18866]);
  // Three values, exactly: the family's codes state three and the emitter refuses any other shape.
  assert.throws(() => pulsesOfLongToggle(t, [0x7n, 0x0n]), /three values/);
});

test('a quaternary record sends two bits per space, and the emitter refuses what no digit can say', () => {
  // Section 169, Galaxis 16 Bit Quad Toggle: four space lengths are the digits 0 to 3, a constant mark
  // closes every cell, a start digit of 0 precedes the values, and the gap words are stored verbatim.
  const t = { firstMark: 415, mark: 160, spaces: [275, 445, 610, 775] as const, digits: [8, 1, 7],
    gap: [32767, 32767, 26716] };
  const built = pulsesOfQuad(t, [0x2340n, 0x0n, 0x2601n]);
  // One opening mark, a start cell, sixteen value cells, three gap words: all word counts exact,
  // because a cell is one space word and one mark word and nothing merges.
  assert.equal(built.length, 1 + 2 * (1 + 8 + 1 + 7) + 3);
  assert.deepEqual(built.slice(0, 7).map((p) => `${p.mark ? '+' : '-'}${p.us}`),
    // the start digit, then 0x2340's leading quaternary digits 0, 2, 0: spaces 275, 610, 275
    ['+415', '-275', '+160', '-275', '+160', '-610', '+160']);
  assert.deepEqual(built.slice(-3).map((p) => p.us), [32767, 32767, 26716]);
  // A value too wide for its stated digit count is a refusal, not a wider cell.
  assert.throws(() => pulsesOfQuad(t, [0x2340n, 0x4n, 0x2601n]), /does not fit in 1 quaternary/);
  // And the family states three values, exactly.
  assert.throws(() => pulsesOfQuad(t, [0x2340n, 0x0n]), /states 3 values/);
});

test('a mark that rides with the bit is read as two pairs and emitted back, section 170', () => {
  // **Three families carry two (mark, space) pairs instead of one flat**: every set cell is one pair
  // and every clear cell the other. This is Panasonic 16 Bit's shape as its one record stores it,
  // headerless, a clear bit as 521 with 1575 and a set bit as 525 with 527. A reader demanding one
  // flat length refused it, and the whole family with it.
  const cell = (bit: boolean): Pulse[] => bit
    ? [{ mark: true, us: 525 }, { mark: false, us: 527 }]
    : [{ mark: true, us: 521 }, { mark: false, us: 1575 }];
  // 0xC508 as our decoder reads it, long space as the set bit: 1100 0101 0000 1000.
  const bits = [...'1100010100001000'].map((one) => one === '1');
  // In wire terms the long space carries the set bit, so the cell above is inverted: our decoder's
  // one is the 1575 space. Build the train the way the record stores it.
  const train = bits.flatMap((bit) => bit ? [{ mark: true, us: 521 }, { mark: false, us: 1575 }]
                                          : [{ mark: true, us: 525 }, { mark: false, us: 527 }]);
  const frame = framesOfPulses(train, 0).find((one) => one.bits === 16);
  assert.ok(frame !== undefined);
  assert.equal(frame.value, 0xC508n);
  const t = timingsOfFrame(train, frame, 0);
  assert.ok(t !== undefined, 'the correlated two mark shape reads');
  assert.deepEqual([t.flat, t.oneMark, t.zero, t.one], [525, 521, 527, 1575]);
  // And the encoder puts the right mark on each cell, so the round trip is byte for byte.
  assert.deepEqual(pulsesOfFrame(t, 16, 0xC508n), train);

  // **The control: an uncorrelated second mark stays a refusal.** Swap two marks between clusters so
  // both lengths still appear but no longer follow the bit, and the reading has to go away, because
  // accepting it would write down a flat duration the record does not have.
  const broken = train.map((one) => ({ ...one }));
  // train[0] is a set cell's mark (521), train[4] a clear cell's (525); exchange them.
  broken[0]!.us = 525;
  broken[4]!.us = 521;
  const off = framesOfPulses(broken, 0).find((one) => one.bits === 16);
  assert.ok(off !== undefined, 'the bits still read, since the spaces did not move');
  assert.equal(timingsOfFrame(broken, off, 0), undefined, 'the timings refuse');
});

test('the stated route emits Panasonic 16 Bit from its catalogue number alone', () => {
  // The family is inverted, section 170: the stated 0x3AF7 is the complement of what our decoder
  // reads, so the entry carries zero 1575 above one 527 and the two marks exchanged with them. The
  // whole chain from the catalogue string to pulses, with no record to copy from.
  const pulses = pulsesOfStatedCode('Panasonic 16 Bit', 16, 0x3AF7n);
  assert.ok(pulses !== undefined);
  // Headerless: the train opens on its first bit cell, and 0x3AF7 opens on two clear bits, each a
  // 521 mark with the 1575 space.
  assert.deepEqual(pulses.slice(0, 4).map((one) => one.us), [521, 1575, 521, 1575]);
  assert.equal(pulses.length, 32, 'sixteen cells and nothing else');
});

test('a block solves its pads from the total, and refuses what does not come out whole', () => {
  // Section 171. The shape is JVC's: a lead in copy, two bare copies, a terminator mark before each
  // pad, and the final pad one microsecond longer, which is how every padded family stores its block.
  const t: FrameTimings = { header: [8400, 4200], flat: 500, zero: 500, one: 1600, carries: 'space' };
  const tail = {
    items: [
      { copy: 'full' }, { words: [500] }, { pad: 0 },
      { copy: 'bare' }, { words: [500] }, { pad: 0 },
      { copy: 'bare' }, { words: [500] }, { pad: 1 },
    ],
    total: 147601,
  } as const;
  const block = pulsesOfBlock({ timings: t }, [{ bits: 16, value: 0xC508n }], tail);
  // The one arithmetic: the total is reached exactly, and the three pads share one value.
  assert.equal(block.reduce((n, one) => n + one.us, 0), 147601);
  const pads = [block[35]!, block[69]!, block[103]!];
  assert.ok(pads.every((one) => !one.mark));
  assert.equal(pads[1]!.us, pads[0]!.us);
  assert.equal(pads[2]!.us, pads[0]!.us + 1);

  // **The refusals.** A pad without the total it solves against is underdetermined.
  assert.throws(() => pulsesOfBlock({ timings: t }, [{ bits: 16, value: 0xC508n }],
    { items: [{ copy: 'full' }, { pad: 0 }] }), /needs the total/);
  // A room that does not divide into whole microseconds is a block the family never stored: this
  // frame lasts 34100, so 147601 leaves 113501 over two pads, and half a microsecond is refused.
  assert.throws(() => pulsesOfBlock({ timings: t }, [{ bits: 16, value: 0xC508n }],
    { items: [{ copy: 'full' }, { pad: 0 }, { pad: 0 }], total: 147601 }), /no whole pad fits/);
  // A value whose frame outgrows the total has no pad to emit, rather than a negative one.
  assert.throws(() => pulsesOfBlock({ timings: t }, [{ bits: 16, value: 0xC508n }],
    { items: [{ copy: 'full' }, { pad: 0 }], total: 30000 }), /no whole pad fits/);
  // And a biphase family has no bare copy to ask for.
  assert.throws(() => pulsesOfBlock(
    { biphase: { mark: 889, space: 889, lead: [{ mark: true, us: 889 }], setIsMark: false } },
    [{ bits: 13, value: 0x1000n }], { items: [{ copy: 'bare' }] }), /no bare copy/);
  // And a tail may only name a frame the code states.
  assert.throws(() => pulsesOfBlock({ timings: t }, [{ bits: 16, value: 0xC508n }],
    { items: [{ copy: 'full' }, { copy: 'full', at: 1 }] }), /states no frame 1/);
});

/**
 * A press's send count is how many copies of the held block end the first block, sections 228, 258 and 348.
 *
 * **Why the copies of the held block and not the first block's copy count.** The first block is what one press
 * sends and the second is what repeats while the key is down, section 127, so the second holds exactly one
 * repetition, and Logitech's definition writes the first as the start once and the repetition as many times as a
 * press repeats, section 228. Matching the held block against the end of the first removes what the family puts
 * in a press rather than what the setting does: the Harmony One receiver carries a 48 bit family whose blocks hold
 * three copies and one, and a 15 bit Sharp one whose blocks hold six and two, and both come out at three. And it
 * leaves out a start that is a frame of its own: the set top box's `Kreatel IP 22 Bit` intro, which the first block's
 * copies divided by the held block's read as a fourth copy, is the three section 348 rebuilds it at,
 * and the Harmony 700's dual family, whose start is its first frame and whose repetition its second, reads one.
 *
 * **The records that do not answer are named rather than tolerated**: every one is the Harmony 525's, whose class 5
 * blocks are not durations, so no copy of a held block is found in them. The first block's copies divided by the
 * held block's read 1 off them, a reading of words that are not intervals.
 */
test('a press repeats the code as many times as copies of the held block end the first block',
  skipWithoutLab(), () => {
  let records = 0;
  let withBothBlocks = 0;
  let answered = 0;
  let groups = 0;
  let oneCount = 0;
  const unanswered = new Map<string, number>();
  const counts = new Map<number, number>();
  for (const name of SECTION_32_CONFIGS) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      const seen = new Set<number>();
      for (const record of group.addresses) {
        records += 1;
        const pointers = irHeaderPointers(c, record);
        const once = pointers[0];
        const held = pointers[1];
        const both = once !== undefined && held !== undefined && once !== 0 && held !== 0
          && irBlockWords(c, once) !== undefined && irBlockWords(c, held) !== undefined;
        if (both) withBothBlocks += 1;
        const sends = irSendsPerPress(c, record);
        if (sends === undefined) {
          if (both) unanswered.set(name, (unanswered.get(name) ?? 0) + 1);
          continue;
        }
        assert.ok(both, `0x${record.toString(16)} of ${name} answered without both blocks`);
        answered += 1;
        seen.add(sends);
        counts.set(sends, (counts.get(sends) ?? 0) + 1);
      }
      if (seen.size === 0) continue;
      groups += 1;
      if (seen.size === 1) oneCount += 1;
    }
  }
  assert.equal(records, 4147);
  assert.equal(withBothBlocks, 1913);
  // The claim with teeth: every record naming both blocks answers but the Harmony 525's, all of them named here.
  assert.deepEqual([...unanswered], [['h525_config', 105]]);
  assert.equal(answered, withBothBlocks - 105);
  // One count per device group, on every group that answers: the Harmony 700's record of 643717 microseconds, in
  // which no boundary between frames is found, reads as its siblings do, since a copy is matched and not cut.
  assert.equal(groups, 60);
  assert.equal(oneCount, 60);
  // Two values, the two Logitech's own data uses for a count it states: their per device field reads 0, 1 or 3 and
  // their protocol definitions state 0, 1 or 3.
  assert.deepEqual([...counts].sort((a, b) => a[0] - b[0]), [[1, 1351], [3, 457]]);
});

/**
 * The calibration, section 258: two configurations Logitech compiled to our own specification.
 *
 * **The answer was known before the measurement.** The three devices on that account are the ones
 * sections 121 and 125 chose in advance, and the live service states `PressMinRepeats` 3 for each of
 * them. Six device groups over two architectures, every one at three, by a route that shares no code
 * with the service reply. That is what separates this reading from a coincidence of the corpus, where
 * every group of a family carries one count and so cannot tell a family's rule from a device's
 * setting.
 */
test('the two configurations compiled to our own specification send every code three times',
  skipUnless(...CALIBRATION), () => {
    let groups = 0;
    let records = 0;
    for (const name of CALIBRATION) {
      const c = mustLoad(name);
      for (const group of irGroups(c) ?? []) {
        const seen = new Set<number | undefined>();
        for (const record of group.addresses) {
          const sends = irSendsPerPress(c, record);
          if (sends === undefined) continue;
          records += 1;
          seen.add(sends);
        }
        if (seen.size === 0) continue;
        groups += 1;
        assert.deepEqual([...seen], [3], `${name} group ${groups - 1} does not send three times`);
      }
    }
    assert.equal(groups, 6);
    assert.equal(records, 388);
  });

/**
 * `blockCopies` is structural, so it counts a biphase family the same way, section 258.
 *
 * The two families in this corpus carrying the most copies are one of each kind, which is why the
 * count cannot be a decode: the set top box group is `Kreatel IP 22 Bit`, whose bits are half cells no
 * pulse width reader will touch, and it holds four copies where the receiver's pulse width family
 * holds three.
 */
test('a block states its copies without being decoded', skipUnless('one_config'), () => {
  const c = mustLoad('one_config');
  const groups = irGroups(c) ?? [];
  // Group 4 is the set top box, a biphase family, and group 0 the receiver, a pulse width one.
  // The first record of a group that names both blocks: about half name only the first, so which one
  // that is is a property of the sample rather than of the reading.
  const first = (group: number): number[] => {
    for (const record of groups[group]!.addresses) {
      const at = irHeaderPointers(c, record);
      const once = at[0] === undefined ? undefined : irBlockWords(c, at[0]);
      const held = at[1] === undefined ? undefined : irBlockWords(c, at[1]);
      if (once !== undefined && held !== undefined) return [blockCopies(once), blockCopies(held)];
    }
    throw new Error(`group ${group} names no record with both blocks`);
  };
  assert.deepEqual(first(4), [4, 1]);
  assert.deepEqual(first(0), [3, 1]);
  // **The floor is what the count rests on, and here is the record that shows it.** The television's
  // block ends in a long silence, so `frameSegments` cuts it into two, of which the second is four
  // pulses and no frame. Without the floor every such block would count one copy too many, and this
  // group would read as a device that sends twice.
  const television = groups[2]!.addresses.find((record) => {
    const at = irHeaderPointers(c, record);
    return at[0] !== undefined && at[1] !== undefined && irBlockWords(c, at[1]) !== undefined;
  })!;
  const words = irBlockWords(c, irHeaderPointers(c, television)[0]!)!;
  assert.equal(frameSegments(mergedIntervals(pulsesOfWords(words)), true).length, 2);
  assert.equal(blockCopies(words), 1);
});

/**
 * The send count on a fifth architecture, section 259.
 *
 * A Harmony 350's infrared slot was unnamed until its firmware's section seeker named it, so nothing
 * here could read one of its codes at all. With raw slot 4 placed, `irSendsPerPress` answers on 106 of
 * its 130 records and every one is 3, across all three of its non-empty device groups.
 *
 * **One container, so this is a fifth architecture agreeing rather than a fifth measurement.** A
 * previous owner's configuration names its devices as that owner did, and nothing ties them to an entry
 * the live service can be asked about, so there is no stated number to score the 3 against, unlike the six device groups of the compiled pair above.
 */
test('a Harmony 350 states a send count too, and it is three',
  skipUnless('h350_config'), () => {
    const c = mustLoad('h350_config');
    assert.equal(c.architecture, 16);
    const groups = irGroups(c) ?? [];
    assert.equal(groups.length, 8);
    let records = 0;
    let answered = 0;
    const counts = new Map<number, number>();
    for (const group of groups) {
      const seen = new Set<number>();
      for (const record of group.addresses) {
        records += 1;
        const sends = irSendsPerPress(c, record);
        if (sends === undefined) continue;
        answered += 1;
        seen.add(sends);
        counts.set(sends, (counts.get(sends) ?? 0) + 1);
      }
      // Per group as well as overall, which is the property that makes it a device setting.
      if (seen.size > 0) assert.deepEqual([...seen], [3]);
    }
    assert.equal(records, 130);
    assert.equal(answered, 106);
    assert.deepEqual([...counts], [[3, 106]]);
    // The blocks that named the slot: the once block opens on 50 ms of silence, section 174, and the
    // held block opens on a mark. That is what puts once and held in their base positions rather than
    // a shape match, so it is asserted rather than described.
    const first = groups[0]!.addresses[0]!;
    const pointers = irHeaderPointers(c, first);
    const once = irBlockWords(c, pointers[0]!)!;
    const held = irBlockWords(c, pointers[1]!)!;
    assert.equal(once[0], 0x7fff, 'the once block does not open on a maximal space');
    assert.equal((once[0]! & IR_PULSE_MAX) + (once[1]! & IR_PULSE_MAX), 50000);
    assert.ok((held[0]! & IR_PULSE_MARK) !== 0, 'the held block does not open on a mark');
    // And the copies are what the ratio divides: three in the once block, one in the held.
    assert.equal(blockCopies(once), 3);
    assert.equal(blockCopies(held), 1);
  });

/** The five arch 16 containers, which sit outside every corpus wide population, section 194. */
const ARCH16 = FILE_BASED_FAMILY.full;

/**
 * `biphaseFrames` gives the same answer whether or not its caller trims the leading gap, section 266.
 *
 * **The bug this pins was an undocumented precondition, and that is why the assertion is an
 * equivalence rather than a count.** `halfCells` collected intervals until one was too long to be a
 * half cell, and broke on it, whichever end of the train it sat at. So a block that **opens** with a
 * gap collected nothing at all, failed the minimum bit count and returned empty. Every caller inside
 * `bin/protocols.ts` passes its train through `fromFirstMark` first and so never met it, which is how
 * a public reader in this file kept a requirement none of its callers documented and the measured
 * rhythm table never noticed.
 *
 * **411 records read by nothing at all**, including every infrared record of the as found Harmony 350,
 * which is what section 261 measured as three biphase groups that no reader here reads.
 *
 * **Asserting the equivalence is what stops it coming back**, where asserting the count would pass
 * again the moment somebody reintroduced the break and moved the number. A caller holding raw block
 * words and a caller holding a trimmed train are the same question, and the reader has to agree with
 * itself about it.
 */
test('the biphase reader does not require its caller to trim the leading gap',
  skipUnless(...CONTAINERS, ...ARCH16), () => {
  let records = 0;
  let read = 0;
  let openedWithAGap = 0;
  for (const name of [...CONTAINERS, ...ARCH16]) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        const first = irHeaderPointers(c, record)[0];
        const words = first === undefined ? undefined : irBlockWords(c, first);
        if (words === undefined) continue;
        records += 1;
        const raw = pulsesOfWords(words);
        const trimmed = fromFirstMark(raw);
        const untrimmed = biphaseFrames(raw);
        const already = biphaseFrames(trimmed);
        // The equivalence, per record and on the value rather than on the count, since a reader that
        // returned a different frame for the same code would be worse than one that returned none.
        assert.deepEqual(untrimmed.map((one) => `${one.bits}:${one.value.toString(16)}`),
          already.map((one) => `${one.bits}:${one.value.toString(16)}`),
          `${name} 0x${record.toString(16)} reads differently untrimmed`);
        if (untrimmed.length > 0) read += 1;
        if (raw.length > trimmed.length) openedWithAGap += 1;
      }
    }
  }
  assert.equal(records, 5232, 'the population moved');
  // 523 read as biphase, against 112 before the leading gap was skipped, measured over this file's
  // own container list plus the five arch 16 containers.
  assert.equal(read, 523);
  // And the population the fix is about is most of the corpus, which is why the equivalence above is
  // worth asserting per record: a block opening with a gap is the common case, not the odd one.
  assert.equal(openedWithAGap, 3871, 'the blocks that open with a gap');
});

/**
 * The pulse reader and the biphase reader claim disjoint sets of records, section 266.
 *
 * **The control on the fix above.** Skipping a leading gap could only be wrong by making the biphase
 * reader accept trains it should refuse, and the sharpest evidence against that is that it still
 * refuses every one of the 2598 records the pulse distance reader reads. A record read by both would
 * be a code with two self consistent readings and no way to choose, which is exactly what `irFrame`
 * refuses a two reading record for.
 */
test('no record reads as both a pulse distance frame and a biphase one',
  skipUnless(...CONTAINERS, ...ARCH16), () => {
  let pulse = 0;
  let both = 0;
  for (const name of [...CONTAINERS, ...ARCH16]) {
    const c = mustLoad(name);
    for (const group of irGroups(c) ?? []) {
      for (const record of group.addresses) {
        if (irFrame(c, record) === undefined) continue;
        pulse += 1;
        const first = irHeaderPointers(c, record)[0];
        const words = first === undefined ? undefined : irBlockWords(c, first);
        if (words === undefined) continue;
        if (biphaseFrames(pulsesOfWords(words)).length > 0) both += 1;
      }
    }
  }
  assert.equal(pulse, 3838, 'the pulse distance population moved');
  assert.equal(both, 0, 'a record reads as both, so one of the two readers is too permissive');
});

/**
 * A Panasonic television's power codes are sent as many times as fit in the hold its account states,
 * section 305.
 *
 * On the Harmony 600 the television stores `PowerOn` and `PowerOff` at seven copies and its other codes
 * at three, which is what Logitech's codeset states for every command. The Harmony 650 was then
 * programmed through MyHarmony with the same model, and the prediction written before that configuration was read
 * was seven for the two power codes and three for the rest. The account record behind the 650 is what
 * explains it: its power feature holds `PowerOn` and `PowerOff` for 1000 ms, and none of the other
 * seven power actions on that record, on four devices, states a hold; Kodi has none. One copy of either code lasts about 134.6 ms, so seven fit in a
 * second and an eighth would not, which is the closure: the count read off the frames against the
 * duration read off the account, two sources with nothing in common.
 *
 * What it does not settle: whether the compiler floors or merely stays under, since 1000 ms between
 * seven and eight copies is consistent with both, and why the PlayStation's codes stand at 36 and 30
 * with no hold stated. And whether 1000 ms is MyHarmony's default for this device or was set on the
 * account is not something these bytes say.
 */
test('a Panasonic television sends its power codes as many times as fit in the 1000 ms its account holds them',
  skipUnless('h650_panasonic_config', 'h650_panasonic_account_features', 'h650_panasonic_catalogue_features',
    'h600_kpn15_restored_region'), () => {
    // The account: of every power action on the record exactly two state a duration, and both belong to
    // the television, device 83914102, whose catalogue entry is 304807.
    const features = JSON.parse(readFileSync(imagePath('h650_panasonic_account_features')!, 'utf8')) as {
      GetUserFeaturesResult: { Key: { Value: number }; Value: { __type: string; [k: string]: unknown }[] }[];
    };
    type Action = { IRCommandName?: string; Duration: number | null };
    const held: string[] = [];
    for (const device of features.GetUserFeaturesResult) {
      for (const feature of device.Value) {
        if (!feature.__type.startsWith('PowerFeature')) continue;
        for (const list of ['PowerOnActions', 'PowerOffActions', 'PowerToggleActions'] as const) {
          for (const action of (feature[list] as Action[] | null) ?? []) {
            if (action.Duration !== null) held.push(`${device.Key.Value} ${action.IRCommandName}=${action.Duration}`);
          }
        }
      }
    }
    assert.equal(features.GetUserFeaturesResult.length, 6, 'six devices on the 650\'s account record');
    assert.deepEqual(held.sort(), ['83914102 PowerOff=1000', '83914102 PowerOn=1000']);
    const holdUs = 1000 * 1000;

    // And the catalogue: the same two holds, copied off the model's entry with no device behind them, so
    // the account's value is the catalogue's and not something entered.
    const catalogue = JSON.parse(readFileSync(imagePath('h650_panasonic_catalogue_features')!, 'utf8')) as {
      CopyFeaturesFromGlobalDeviceResult: { __type: string; [k: string]: unknown }[];
    };
    const power = catalogue.CopyFeaturesFromGlobalDeviceResult.filter((f) => f.__type.startsWith('PowerFeature'));
    assert.equal(power.length, 1);
    assert.deepEqual((['PowerOnActions', 'PowerOffActions'] as const).flatMap((list) =>
      (power[0]![list] as Action[]).map((a) => `${a.IRCommandName}=${a.Duration}`)), ['PowerOn=1000', 'PowerOff=1000']);
    assert.deepEqual(power[0]!['DeviceId'], { IsPersisted: false, Value: 0 });

    const copiesOf = (c: ReturnType<typeof parse>, group: number) => irGroups(c)![group]!.addresses.map((record) => {
      const [once, again] = irHeaderPointers(c, record);
      const words = irBlockWords(c, once!)!;
      return {
        copies: blockCopies(words),
        held: again ? blockCopies(irBlockWords(c, again)!) : 0,
        us: words.reduce((sum, w) => sum + (w & 0x7fff), 0),
        words,
      };
    });

    // The 650: the television is its second group, 85 codes. Two at seven, every other at three.
    const h650 = mustLoad('h650_panasonic_config');
    const tv650 = copiesOf(h650, 1);
    assert.equal(tv650.length, 85);
    assert.deepEqual(tv650.flatMap((r, i) => (r.copies === 7 ? [i] : [])), [9, 10]);
    assert.equal(tv650.filter((r) => r.copies === 3).length, 83);
    // The two seven copy codes repeat nothing while held, so a press of them is the whole block.
    assert.deepEqual([tv650[9]!.held, tv650[10]!.held], [0, 0]);
    // The closure: how many whole copies of each code fit inside the hold the account states. Without
    // the last gap an eighth copy of `PowerOn` would overrun by about 2 ms, so the margin is thin. The
    // compiler's own rule, section 308, counts the frames that start inside the hold at the 143.3 ms the
    // family's definition states, where seven start and an eighth would not.
    for (const r of [tv650[9]!, tv650[10]!]) assert.equal(Math.floor(holdUs / (r.us / r.copies)), r.copies);
    assert.deepEqual([tv650[9]!.us, tv650[10]!.us], [954486, 942306]);

    // The LG television on the same remote holds no power hold on the account, and its power codes are
    // at one copy like all of its 83 codes.
    const lg = copiesOf(h650, 0);
    assert.equal(lg.length, 83);
    assert.equal(lg.filter((r) => r.copies === 1).length, 83);

    // The 600: the same two blocks, word for word, at codes 42 and 49 of its 81.
    const tv600 = copiesOf(mustLoad('h600_kpn15_restored_region'), 0);
    assert.equal(tv600.length, 81);
    assert.deepEqual(tv600.flatMap((r, i) => (r.copies === 7 ? [i] : [])), [42, 49]);
    assert.deepEqual(tv600[42]!.words, tv650[10]!.words);
    assert.deepEqual(tv600[49]!.words, tv650[9]!.words);
  });

// Helpers for sections 306 and 307, which read a held power record's frames and tie it to the catalogue.
// Frame start and end times in a block, on merged intervals, so a pause spelled as several words
// counts as one space. Each frame keeps its mark and space durations so two can be compared.
const heldFramesOf = (words: readonly number[]) => {
  const out: { start: number; end: number; shape: number[] }[] = [];
  let t = 0;
  let start = -1;
  let markEnd = 0;
  let shape: number[] = [];
  for (const one of mergedIntervals(pulsesOfWords(words))) {
    if (one.mark) {
      if (start < 0) start = t;
      t += one.us;
      markEnd = t;
      shape.push(one.us);
    } else {
      t += one.us;
      if (start < 0) continue;
      if (one.us > 10000) {
        out.push({ start, end: markEnd, shape });
        start = -1;
        shape = [];
      } else {
        shape.push(one.us);
      }
    }
  }
  if (start >= 0) out.push({ start, end: markEnd, shape });
  return out;
};
// A frame as its marks and its spaces read long or short, which is enough to tell one code from
// another within a family and needs no decode.
// A frame's spaces are grouped into classes of lengths within a fifth of each other and numbered by size,
// so a family that spells a bit as two long spaces is read as precisely as one using a short and a long.
// `marks` groups the marks the same way, for a family that spells its bits in its marks, Sony's, where every
// code would otherwise read alike.
const frameSignature = (shape: readonly number[], marks = false) => {
  const classesOf = (lengths: readonly number[], within: number) => {
    const classes: number[] = [];
    for (const us of [...lengths].sort((a, b) => a - b)) if (classes.length === 0 || us > classes.at(-1)! * within) classes.push(us);
    return (us: number) => classes.filter((one) => one <= us * within).length - 1;
  };
  const classOf = classesOf(shape.filter((_, i) => i % 2 === 1), 1.2);
  const markOf = classesOf(shape.filter((_, i) => i % 2 === 0), 1.3);
  return shape.map((us, i) => (i % 2 === 0 ? (marks ? `m${markOf(us)}` : 'm') : String(classOf(us)))).join('');
};
const catalogueFrameSignature = (slug: string, file: string, command: string, marks = false) => {
  const device = JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, 'devices', slug, `${file}.json`), 'utf8')) as { codeset: string };
  const codes = (JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, device.codeset), 'utf8')) as {
    commands: { name: string; pronto: string }[];
  }).commands;
  const words = codes.find((one) => one.name === command)!.pronto.split(' ').map((w) => parseInt(w, 16));
  const period = words[1]! * 0.241246;
  const shape: number[] = [];
  for (let i = 4; i < words.length; i += 1) {
    const us = words[i]! * period;
    if (i % 2 === 1 && us > 10000) break;
    shape.push(us);
  }
  return frameSignature(shape, marks);
};

/**
 * Section 306: how Logitech's compiler turns a catalogue power press held for a stated time into frames.
 * Four catalogue devices with holds from 300 ms to 15 seconds and the section 305 television as the
 * control were put on the first test account's Harmony 700 and Harmony 650 records, each record compiled
 * by Logitech's service and the devices removed again, so no remote ever held them. The holds and each
 * device's minimum repeats are read out of the archive here, and the frames out of the compiles, so the
 * two ends of every comparison come from sources with nothing in common past Logitech's database.
 *
 * **On this compile: as many frames as end inside the hold**, the gap after the last one allowed to run
 * past it. That is not the compiler's rule: section 307 found five families counting the frames that start
 * inside the hold, and the three families here other than the television's give the same count either way.
 * A frame is what lies between two spaces over 10 ms, so a family that sends a different repeat frame
 * after the first, JVC's and the `Toshiba 32 Bit` one, counts its repeats too. Nine of the ten held
 * records are above their device's minimum and fit it exactly. The tenth, a 300 ms hold, holds what the
 * same command's ordinary press sends, three frames where two end inside the hold; that floor rests on
 * this one record, and a hold too short to change anything, or counting the frames that start inside the
 * hold, would explain it as well.
 *
 * Every pinned record's first frame spells the catalogue's own code for the command named, each space
 * read as long or short. The nine are also found again by shape: in the five groups they sit in, every record that carries no held block and more frames than
 * the device's minimum is one of them. The tenth cannot be found by shape, since every power step and every
 * digit of that device has the same three frames: beside its catalogue match, its frame is the frame of
 * exactly one other record in the group, the ordinary press that carries a lead in and a held block, and
 * it holds as many frames as that press.
 */
test('on section 306\'s compiles every held power record above its minimum ends inside the hold, and the one hold shorter than a press sends a press',
  needing(skipWithoutIrArchiveSample(), skipUnless('h700_power_hold_compile', 'h650_power_hold_compile')), () => {
    type Held = { fixture: string; group: number; record: number; slug: string; file: string; power: 'on' | 'off' | 'toggle' };
    const HELD: Held[] = [
      { fixture: 'h700_power_hold_compile', group: 6, record: 39, slug: 'Panasonic', file: 'TX-P42GT30E', power: 'on' },
      { fixture: 'h700_power_hold_compile', group: 6, record: 69, slug: 'Panasonic', file: 'TX-P42GT30E', power: 'off' },
      { fixture: 'h700_power_hold_compile', group: 0, record: 32, slug: 'Barco', file: '6300', power: 'off' },
      { fixture: 'h700_power_hold_compile', group: 3, record: 4, slug: 'JVC', file: 'DLA-HD10KU', power: 'on' },
      { fixture: 'h700_power_hold_compile', group: 3, record: 1, slug: 'JVC', file: 'DLA-HD10KU', power: 'off' },
      { fixture: 'h650_power_hold_compile', group: 5, record: 54, slug: 'Panasonic', file: 'TX-P42GT30E', power: 'on' },
      { fixture: 'h650_power_hold_compile', group: 5, record: 4, slug: 'Panasonic', file: 'TX-P42GT30E', power: 'off' },
      { fixture: 'h650_power_hold_compile', group: 6, record: 6, slug: 'Knoll', file: 'HDP-1100', power: 'on' },
      { fixture: 'h650_power_hold_compile', group: 6, record: 4, slug: 'Knoll', file: 'HDP-1100', power: 'off' },
      { fixture: 'h650_power_hold_compile', group: 1, record: 57, slug: 'Panasonic', file: 'TX-29AK40F', power: 'toggle' },
    ];
    const containers = new Map<string, ReturnType<typeof parse>>();
    const load = (name: string) => containers.get(name) ?? containers.set(name, parse(payloadOf(require_(name)))).get(name)!;
    const blocks = (c: ReturnType<typeof parse>, group: number, record: number) => irHeaderPointers(c, irGroups(c)![group]!.addresses[record]!);
    const seen: string[] = [];
    let partedFromWholeCopies = 0;
    let partedFromStarts = 0;
    for (const held of HELD) {
      const driving = catalogueDriving(IR_ARCHIVE_SAMPLE!, held.slug, held.file);
      const step = driving.power![held.power]!.find((one) => one.kind === 'send' && one.holdMs !== undefined);
      assert.ok(step && step.kind === 'send', `${held.file} states a held power press`);
      const holdUs = step.holdMs! * 1000;
      const minimum = driving.timing.pressMinRepeats;
      const c = load(held.fixture);
      const [once, again] = blocks(c, held.group, held.record);
      const where = `${held.file} record ${held.record}`;
      assert.equal(again ?? 0, 0, `${where} repeats nothing while held`);
      const words = irBlockWords(c, once!)!;
      assert.ok(words[0]! & IR_PULSE_MARK, `${where} opens on a mark, with no lead in`);
      const frames = heldFramesOf(words);
      // The record is the named command's: its first frame spells the catalogue's own code for it, each
      // space read as long or short, with as many marks. That is what makes the pin a claim.
      assert.equal(frameSignature(frames[0]!.shape), catalogueFrameSignature(held.slug, held.file, step.command), `${where} is ${step.command}`);
      const inside = frames.filter((one) => one.end <= holdUs).length;
      const startsInside = frames.length === 1 ? 1 : (() => {
        // Frames whose start falls inside the hold, the spacing extended past the block's end.
        const spacing = frames.at(-1)!.start - frames.at(-2)!.start;
        let count = frames.filter((one) => one.start < holdUs).length;
        for (let next = frames.at(-1)!.start + spacing; next < holdUs; next += spacing) count += 1;
        return count;
      })();
      if (startsInside !== frames.length) partedFromStarts += 1;
      const last = frames.at(-1)!;
      if (frames.length > minimum) {
        // Every frame ends inside the hold, and one more at the same spacing would not.
        assert.equal(inside, frames.length, where);
        assert.ok(last.end + (last.start - frames.at(-2)!.start) > holdUs, where);
        // Counting whole copies with their gaps, the reading section 305 left open, is one short here
        // wherever the gaps of the last copy would overrun.
        if (Math.floor(holdUs / ((last.start - frames[0]!.start) / (frames.length - 1))) !== frames.length) partedFromWholeCopies += 1;
      } else {
        // The one record at its minimum: fewer frames end inside the hold than it holds, and it holds what
        // the ordinary press of the same command sends. That press is the only other record in the group
        // whose frame is this one's, and it carries a lead in and a held block.
        assert.ok(inside < frames.length, `${where}: more frames than end inside the hold`);
        const key = JSON.stringify(frames[0]!.shape);
        const same = irGroups(c)![held.group]!.addresses.flatMap((_, index) => {
          if (index === held.record) return [];
          const [first] = blocks(c, held.group, index);
          const theirs = heldFramesOf(irBlockWords(c, first!)!);
          return theirs.length > 0 && JSON.stringify(theirs[0]!.shape) === key ? [index] : [];
        });
        assert.equal(same.length, 1, `${where}: one ordinary press of the same command`);
        const [pressOnce, pressHeld] = blocks(c, held.group, same[0]!);
        assert.ok(pressHeld, `${where}: the ordinary press repeats while held`);
        const pressWords = irBlockWords(c, pressOnce!)!;
        assert.ok(!(pressWords[0]! & IR_PULSE_MARK), `${where}: the ordinary press opens on a lead in`);
        assert.equal(frames.length, heldFramesOf(pressWords).length, `${where}: as many frames as the press`);
      }
      seen.push(`${held.file} ${held.power} ${frames.length}`);
    }
    assert.deepEqual(seen, [
      'TX-P42GT30E on 7', 'TX-P42GT30E off 7', '6300 off 130', 'DLA-HD10KU on 111', 'DLA-HD10KU off 111',
      'TX-P42GT30E on 7', 'TX-P42GT30E off 7', 'HDP-1100 on 8', 'HDP-1100 off 5', 'TX-29AK40F toggle 3',
    ]);
    // The Barco, both JVC codes and both Knoll codes: whole copies with their gaps give 129, 110, 7 and 4.
    // Only the television's four agree, where one more frame would overrun the hold by 2.1 ms and 16 ms.
    assert.equal(partedFromWholeCopies, 5);
    // Counting the frames that start inside the hold parts only on the television's four, where it gives
    // 8, so that one codeset is all that separates the two.
    assert.equal(partedFromStarts, 4);

    // Found by shape rather than by pin: in each group holding one of the nine, the records with no held
    // block and more frames than the device's minimum are exactly the pinned ones.
    for (const [fixture, group, slug, file, pinned] of [
      ['h700_power_hold_compile', 6, 'Panasonic', 'TX-P42GT30E', [39, 69]],
      ['h700_power_hold_compile', 0, 'Barco', '6300', [32]],
      ['h700_power_hold_compile', 3, 'JVC', 'DLA-HD10KU', [1, 4]],
      ['h650_power_hold_compile', 5, 'Panasonic', 'TX-P42GT30E', [4, 54]],
      ['h650_power_hold_compile', 6, 'Knoll', 'HDP-1100', [4, 6]],
    ] as const) {
      const c = load(fixture);
      const minimum = catalogueDriving(IR_ARCHIVE_SAMPLE!, slug, file).timing.pressMinRepeats;
      const found = irGroups(c)![group]!.addresses.flatMap((_, index) => {
        const [once, again] = blocks(c, group, index);
        return !again && heldFramesOf(irBlockWords(c, once!)!).length > minimum ? [index] : [];
      });
      assert.deepEqual(found, [...pinned], `${file}`);
    }
  });

/**
 * Section 306, from the other end: the television's own remote. Its power button, heard by the bench
 * infrared receiver, sends the catalogue's `PowerToggle` at least twice for a quick tap and then again at
 * the same spacing for as long as it is held, so the Harmony's seven frames for a one second hold are what
 * holding the original button for a second sends. That the television needs the button held for about a
 * second to switch on is what was seen at the bench, and is not in this file.
 *
 * The receiver's timestamps are the host's, so a single interval jitters; the median is the measurement,
 * and the Harmony's own spacing, read out of the 650's configuration, sits inside the spread.
 */
test('the Panasonic\'s own remote repeats its power code at the Harmony\'s spacing for as long as it is held',
  skipUnless('panasonic_original_remote_power', 'h650_panasonic_config'), () => {
    type Line = { at: string; pulses?: unknown[]; matches?: { command?: string }[] };
    const lines = readFileSync(imagePath('panasonic_original_remote_power')!, 'utf8').trim().split('\n')
      .map((one) => JSON.parse(one) as Line);
    const power = lines.filter((one) => one.matches?.some((m) => m.command === 'PowerToggle'))
      .map((one) => Date.parse(one.at));
    // A burst is frames less than 0.4 s apart; a tap and the next press are seconds apart.
    const bursts: number[][] = [];
    for (const at of power) {
      const last = bursts.at(-1);
      if (last && at - last.at(-1)! <= 400) last.push(at);
      else bursts.push([at]);
    }
    assert.deepEqual(bursts.map((one) => one.length), [2, 2, 2, 8, 3, 2, 48, 2, 13, 2, 8, 3]);
    // A tap is never a single frame.
    assert.equal(Math.min(...bursts.map((one) => one.length)), 2);
    const intervals = bursts.flatMap((one) => one.slice(1).map((at, i) => at - one[i]!)).sort((a, b) => a - b);
    assert.equal(intervals.length, 83);
    const median = intervals[Math.floor(intervals.length / 2)]!;
    assert.equal(median, 134);
    // The Harmony 650's held PowerOn: seven copies in 942306 us, one copy every 134.6 ms.
    const h650 = parse(require_('h650_panasonic_config'));
    const [once] = irHeaderPointers(h650, irGroups(h650)![1]!.addresses[10]!);
    const words = irBlockWords(h650, once!)!;
    const harmony = words.reduce((sum, w) => sum + (w & 0x7fff), 0) / blockCopies(words) / 1000;
    assert.equal(Math.round(harmony * 10), 1346);
    assert.ok(intervals[0]! < harmony && harmony < intervals.at(-1)!, 'the Harmony spacing sits inside what the receiver heard');
  });

/**
 * Section 306, what the television itself needs. A bench run with the television off before every step:
 * Power on its own remote for a tap and for about half, one and one and a half seconds, then the Harmony
 * 650's device mode Power On and its activity. The frames per step are counted out of the monitor log by
 * the run's own step windows; whether the television came on is what was seen at the bench, written here
 * as data because no instrument recorded it.
 */
test('the Panasonic switches on from four power frames and not from three, and the Harmony\'s held seven clear it',
  skipUnless('panasonic_power_threshold_run', 'panasonic_power_threshold_frames', 'h650_panasonic_config'), () => {
    const run = JSON.parse(readFileSync(imagePath('panasonic_power_threshold_run')!, 'utf8')) as {
      startedAt: string; steps: { instruction: string; startedMs: number; endedMs: number }[];
    };
    type Line = { at: string; matches?: { device?: string; command?: string }[] };
    const lines = readFileSync(imagePath('panasonic_power_threshold_frames')!, 'utf8').trim().split('\n')
      .map((one) => JSON.parse(one) as Line);
    const start = Date.parse(run.startedAt);
    // The first burst of the television's power code in each step, frames less than 0.4 s apart. What
    // follows it in a step is switching the television off again.
    const firstBurst = (step: number) => {
      const { startedMs, endedMs } = run.steps[step]!;
      const power = lines.filter((one) => {
        const at = Date.parse(one.at) - start;
        return at >= startedMs && at < endedMs && one.matches?.some((m) => m.device === 'TV' && /^Power/.test(m.command ?? ''));
      });
      const burst = power.length === 0 ? [] : [power[0]!];
      for (const one of power.slice(1)) {
        if (Date.parse(one.at) - Date.parse(burst.at(-1)!.at) > 400) break;
        burst.push(one);
      }
      return `${burst[0]?.matches?.find((m) => m.device === 'TV')?.command} ${burst.length}`;
    };
    // Steps 2 to 7: a tap, about half, one and one and a half seconds on the original remote, then the
    // Harmony 650's device mode Power On and its activity.
    const heard = [1, 2, 3, 4, 5, 6].map(firstBurst);
    assert.deepEqual(heard, ['PowerToggle 1', 'PowerToggle 4', 'PowerToggle 8', 'PowerToggle 11', 'PowerOn 3', 'PowerOn 7']);
    const cameOn = [false, true, true, true, false, true];
    const frames = heard.map((one) => Number(one.split(' ')[1]));
    const on = frames.filter((_, i) => cameOn[i]);
    const off = frames.filter((_, i) => !cameOn[i]);
    assert.deepEqual([Math.max(...off), Math.min(...on)], [3, 4]);
    // The device mode Power On is an ordinary press, three frames, which is not enough; the activity's is
    // the held record of seven, the configuration's own count.
    const h650 = parse(require_('h650_panasonic_config'));
    const copies = [9, 10].map((record) => blockCopies(irBlockWords(h650, irHeaderPointers(h650, irGroups(h650)![1]!.addresses[record]!)[0]!)!));
    assert.deepEqual(copies, [7, 7]);
  });

/**
 * Section 307: two groups on these compiles. Two more rounds of section 306's method, five catalogue
 * devices in five families chosen where counting the frames that end inside the hold and counting those
 * that start inside it part by a frame, then three more devices in the Panasonic television's own family.
 * The Harmony 650's own television rides along in the second round, its two codes held again. Each held record is found in its group by its first frame spelling the catalogue's code, so the group is
 * pinned and the record within it is not, and each must satisfy the reading named for its row and not the
 * other.
 *
 * The rows marked `end` are all Panasonic power codes, three codes byte identical across four codesets, so
 * this does not tell a family's rule from a code's. The TH-42PA30's power off parts the readings by 0.09 ms
 * on the compiled lengths; the other three `end` rows carry the claim with room.
 *
 * `start` means the last frame starts inside the hold and one more would not; `end` means the last frame
 * ends inside it and one more would not. Every row parts the two, so each is a test of which one holds.
 * What decides between them is the length a frame is counted at, section 308: both groups count the
 * frames that start inside the hold on the lengths Logitech's definition states, and the Panasonic power
 * codes are sent shorter than that. The test below holds the rule; this one keeps the two groups as seen.
 */
test('on section 307\'s compiles a held power press counts the frames that start inside the hold in five families and those that end inside it for the Panasonic power codes',
  needing(skipWithoutIrArchiveSample(), skipUnless('h700_power_hold_compile_2', 'h650_power_hold_compile_2', 'h700_power_hold_compile_3')), () => {
    type Row = { fixture: string; group: number; slug: string; file: string; power: 'on' | 'off' | 'toggle'; family: string; reading: 'start' | 'end' };
    const ROWS: Row[] = [
      { fixture: 'h700_power_hold_compile_2', group: 1, slug: 'Pioneer', file: 'DEH-P47DH', power: 'toggle', family: 'Pioneer 32 Bit', reading: 'start' },
      { fixture: 'h700_power_hold_compile_2', group: 3, slug: 'Mivar', file: '14_M3_TVD', power: 'on', family: 'Philips RECS80 11 Bit', reading: 'start' },
      { fixture: 'h700_power_hold_compile_2', group: 3, slug: 'Mivar', file: '14_M3_TVD', power: 'off', family: 'Philips RECS80 11 Bit', reading: 'start' },
      { fixture: 'h700_power_hold_compile_2', group: 7, slug: 'Thomson', file: 'DSI-4400', power: 'toggle', family: 'Thomson 12 Bit Toggle', reading: 'start' },
      { fixture: 'h650_power_hold_compile_2', group: 0, slug: 'Dell', file: '2300MP', power: 'toggle', family: 'Memorex 32 Bit', reading: 'start' },
      { fixture: 'h650_power_hold_compile_2', group: 7, slug: 'Panasonic', file: 'TX-28A1U', power: 'toggle', family: 'Technics 22 Bit', reading: 'start' },
      // The Harmony 650's own television, still on that record, compiled again.
      { fixture: 'h650_power_hold_compile_2', group: 5, slug: 'Panasonic', file: 'TX-P42GT30E', power: 'on', family: 'PanasonicV2 48 Bit', reading: 'end' },
      { fixture: 'h650_power_hold_compile_2', group: 5, slug: 'Panasonic', file: 'TX-P42GT30E', power: 'off', family: 'PanasonicV2 48 Bit', reading: 'end' },
      { fixture: 'h700_power_hold_compile_3', group: 1, slug: 'Panasonic', file: 'TH-42PA30', power: 'on', family: 'PanasonicV2 48 Bit', reading: 'end' },
      { fixture: 'h700_power_hold_compile_3', group: 1, slug: 'Panasonic', file: 'TH-42PA30', power: 'off', family: 'PanasonicV2 48 Bit', reading: 'end' },
      { fixture: 'h700_power_hold_compile_3', group: 4, slug: 'Panasonic', file: 'CS-29FJ20S', power: 'toggle', family: 'PanasonicV2 48 Bit', reading: 'end' },
      { fixture: 'h700_power_hold_compile_3', group: 3, slug: 'Quasar', file: 'SP2717T', power: 'toggle', family: 'PanasonicV2 48 Bit', reading: 'end' },
    ];
    const containers = new Map<string, ReturnType<typeof parse>>();
    const load = (name: string) => containers.get(name) ?? containers.set(name, parse(payloadOf(require_(name)))).get(name)!;
    const seen: string[] = [];
    for (const row of ROWS) {
      const driving = catalogueDriving(IR_ARCHIVE_SAMPLE!, row.slug, row.file);
      const step = driving.power![row.power]!.find((one) => one.kind === 'send' && one.holdMs !== undefined);
      assert.ok(step && step.kind === 'send', `${row.file} ${row.power} states a held press`);
      const device = JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, 'devices', row.slug, `${row.file}.json`), 'utf8')) as { codeset: string };
      const codes = (JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, device.codeset), 'utf8')) as { commands: { name: string; protocol: string }[] }).commands;
      assert.equal(codes.find((one) => one.name === step.command)!.protocol, row.family, `${row.file} ${step.command}`);
      const want = catalogueFrameSignature(row.slug, row.file, step.command);
      const c = load(row.fixture);
      // The held record: no held block, and its first frame is the command's.
      const found = irGroups(c)![row.group]!.addresses.flatMap((record) => {
        const [once, again] = irHeaderPointers(c, record);
        if (again) return [];
        const frames = heldFramesOf(irBlockWords(c, once!)!);
        return frames.length > driving.timing.pressMinRepeats && frameSignature(frames[0]!.shape) === want ? [frames] : [];
      });
      assert.equal(found.length, 1, `${row.file} ${row.power}: one held record`);
      const frames = found[0]!;
      const holdUs = step.holdMs! * 1000;
      const last = frames.at(-1)!;
      const spacing = last.start - frames.at(-2)!.start;
      const startsInside = last.start < holdUs && last.start + spacing >= holdUs;
      const endsInside = last.end <= holdUs && last.end + spacing > holdUs;
      assert.ok(startsInside !== endsInside, `${row.file} ${row.power}: the two readings part here`);
      assert.equal(startsInside ? 'start' : 'end', row.reading, `${row.file} ${row.power}`);
      seen.push(`${row.file} ${row.power} ${step.holdMs} ${frames.length}`);
    }
    assert.deepEqual(seen, [
      'DEH-P47DH toggle 2000 23', '14_M3_TVD on 1000 9', '14_M3_TVD off 2000 17', 'DSI-4400 toggle 500 7',
      '2300MP toggle 2000 19', 'TX-28A1U toggle 1500 14', 'TX-P42GT30E on 1000 7', 'TX-P42GT30E off 1000 7',
      'TH-42PA30 on 1500 11', 'TH-42PA30 off 1500 11', 'CS-29FJ20S toggle 1500 11', 'SP2717T toggle 1000 7',
    ]);
  });

/**
 * Section 308: one rule under sections 306 and 307. A held power press holds as many frames as **start**
 * inside the hold when every frame is given the length Logitech's protocol definition states for it,
 * rather than the length it is sent at: the segment's `TotalLength` where the definition gives one, and
 * otherwise its header, its trailer and every bit at the mean of its two cell lengths. An opening segment
 * that carries no payload, the JVC family's lead in, is part of the first frame.
 *
 * "Starts inside" against "ends inside" in section 307 was this rule seen through the sent lengths. The
 * Panasonic power codes are sent 7 to 9 ms shorter than their family's stated 143.3 ms, so fewer stated
 * frames fit than sent ones, which read as counting the frames that end inside. The fourth round was
 * chosen so that this rule and the two others section 307 left each predicted a count the other two did
 * not, and only this one was right on all three devices. The lead in clause was added afterwards, for the
 * JVC.
 *
 * Every held record of the test devices in six compiles is here, 27 of them, found in its group by its
 * first frame spelling the catalogue's code, marks and spaces both, among the records with no held block;
 * where several match, the held one has the most frames, and a device holding one command for two times
 * takes them by rank. How many records match is asserted per row. The controls: at the shorter or the
 * longer of the two cells the same arithmetic gets 12 and 18 of 27, and without the lead in 25.
 */
test('every held power record of the test devices in sections 306 to 308 holds as many frames as start inside the hold on the lengths Logitech\'s definitions state',
  needing(skipWithoutIrArchiveSample(), skipUnless('h700_power_hold_compile', 'h650_power_hold_compile', 'h700_power_hold_compile_2',
    'h650_power_hold_compile_2', 'h700_power_hold_compile_3', 'h700_power_hold_compile_4')), () => {
    type Atom = { Value: number };
    type Segment = { Name: string; TotalLength?: number | null; Header?: Atom[] | null; Trailer?: Atom[] | null;
      Payload?: { NumberOfBits: number; Encodings: { Atoms: Atom[] }[] } | null };
    type Definition = { IRSegments: Segment[]; CodeSegments?: Segment[] | null;
      KeyCode: { Start?: { SegmentName: string }[] | null; Repeat?: { SegmentName: string }[] | null } };
    type Bit = 'shortest' | 'mean' | 'longest';
    // `lead` false leaves a payload-less opening segment off the first frame, which is the control.

    const sum = (atoms?: Atom[] | null) => (atoms ?? []).reduce((total, one) => total + one.Value, 0);
    const statedFrames = (family: string, holdMs: number, bit: Bit, lead = true) => {
      const file = join(IR_ARCHIVE_SAMPLE!, 'protocols', `${family.replaceAll(' ', '_')}.json`);
      const definition = (JSON.parse(readFileSync(file, 'utf8')) as { definition: Definition }).definition;
      const named = new Map([...definition.IRSegments, ...(definition.CodeSegments ?? [])].map((one) => [one.Name, one]));
      const lengthOf = (segment: Segment) => {
        if (segment.TotalLength) return segment.TotalLength;
        const cells = (segment.Payload?.Encodings ?? []).map((one) => sum(one.Atoms));
        const cell = cells.length === 0 ? 0 : bit === 'shortest' ? Math.min(...cells) : bit === 'longest' ? Math.max(...cells)
          : cells.reduce((total, one) => total + one, 0) / cells.length;
        return sum(segment.Header) + sum(segment.Trailer) + (segment.Payload?.NumberOfBits ?? 0) * cell;
      };
      const start = (definition.KeyCode.Start ?? []).map((one) => named.get(one.SegmentName)!);
      const repeat = (definition.KeyCode.Repeat ?? []).map((one) => named.get(one.SegmentName)!);
      // The frames in order: the opening segments, a payload-less one joining the frame after it, then
      // the repeat for as long as the hold lasts.
      const frames: number[] = [];
      let carry = 0;
      for (const segment of start) {
        carry += lengthOf(segment);
        if (segment.Payload) { frames.push(carry); carry = 0; }
      }
      let count = 0;
      let t = 0;
      for (let i = 0; t < holdMs * 1000; i += 1) {
        const length = i < frames.length ? frames[i]! : lengthOf(repeat[(i - frames.length) % repeat.length]!) + (i === frames.length && lead ? carry : 0);
        count += 1;
        t += length;
      }
      return count;
    };
    type Row = { fixture: string; group: number; slug: string; file: string; power: 'on' | 'off' | 'toggle' };
    const row = (fixture: string, group: number, slug: string, file: string, power: Row['power']): Row => ({ fixture, group, slug, file, power });
    const ROWS: Row[] = [
      row('h700_power_hold_compile', 0, 'Barco', '6300', 'off'),
      row('h700_power_hold_compile', 3, 'JVC', 'DLA-HD10KU', 'on'), row('h700_power_hold_compile', 3, 'JVC', 'DLA-HD10KU', 'off'),
      row('h700_power_hold_compile', 6, 'Panasonic', 'TX-P42GT30E', 'on'), row('h700_power_hold_compile', 6, 'Panasonic', 'TX-P42GT30E', 'off'),
      row('h650_power_hold_compile', 1, 'Panasonic', 'TX-29AK40F', 'toggle'),
      row('h650_power_hold_compile', 5, 'Panasonic', 'TX-P42GT30E', 'on'), row('h650_power_hold_compile', 5, 'Panasonic', 'TX-P42GT30E', 'off'),
      row('h650_power_hold_compile', 6, 'Knoll', 'HDP-1100', 'on'), row('h650_power_hold_compile', 6, 'Knoll', 'HDP-1100', 'off'),
      row('h700_power_hold_compile_2', 1, 'Pioneer', 'DEH-P47DH', 'toggle'),
      row('h700_power_hold_compile_2', 3, 'Mivar', '14_M3_TVD', 'on'), row('h700_power_hold_compile_2', 3, 'Mivar', '14_M3_TVD', 'off'),
      row('h700_power_hold_compile_2', 7, 'Thomson', 'DSI-4400', 'toggle'),
      row('h650_power_hold_compile_2', 0, 'Dell', '2300MP', 'toggle'),
      row('h650_power_hold_compile_2', 5, 'Panasonic', 'TX-P42GT30E', 'on'), row('h650_power_hold_compile_2', 5, 'Panasonic', 'TX-P42GT30E', 'off'),
      row('h650_power_hold_compile_2', 7, 'Panasonic', 'TX-28A1U', 'toggle'),
      row('h700_power_hold_compile_3', 1, 'Panasonic', 'TH-42PA30', 'on'), row('h700_power_hold_compile_3', 1, 'Panasonic', 'TH-42PA30', 'off'),
      row('h700_power_hold_compile_3', 3, 'Quasar', 'SP2717T', 'toggle'),
      row('h700_power_hold_compile_3', 4, 'Panasonic', 'CS-29FJ20S', 'toggle'),
      row('h700_power_hold_compile_4', 1, 'Panasonic', 'TX-D37LT84F', 'on'), row('h700_power_hold_compile_4', 1, 'Panasonic', 'TX-D37LT84F', 'off'),
      row('h700_power_hold_compile_4', 5, 'Sony', 'KE-50MR1E', 'on'), row('h700_power_hold_compile_4', 5, 'Sony', 'KE-50MR1E', 'off'),
      row('h700_power_hold_compile_4', 7, 'Thomson', '25DT60H', 'on'),
    ];
    const containers = new Map<string, ReturnType<typeof parse>>();
    const load = (name: string) => containers.get(name) ?? containers.set(name, parse(payloadOf(require_(name)))).get(name)!;
    const seen: string[] = [];
    const matched: number[] = [];
    const fits = { shortest: 0, mean: 0, longest: 0, nolead: 0 };
    const refused: string[] = [];
    let rebuilt = 0;
    for (const one of ROWS) {
      const driving = catalogueDriving(IR_ARCHIVE_SAMPLE!, one.slug, one.file);
      const step = driving.power![one.power]!.find((each) => each.kind === 'send' && each.holdMs !== undefined);
      assert.ok(step && step.kind === 'send', `${one.file} ${one.power} states a held press`);
      const device = JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, 'devices', one.slug, `${one.file}.json`), 'utf8')) as { codeset: string };
      const codes = (JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, device.codeset), 'utf8')) as {
        commands: { name: string; protocol: string; keycode: string }[];
      }).commands;
      const command = codes.find((each) => each.name === step.command)!;
      const family = command.protocol;
      const want = catalogueFrameSignature(one.slug, one.file, step.command, true);
      const c = load(one.fixture);
      const records = irGroups(c)![one.group]!.addresses.flatMap((record) => {
        const [once, again] = irHeaderPointers(c, record);
        if (again) return [];
        const words = irBlockWords(c, once!)!;
        const frames = heldFramesOf(words);
        return frameSignature(frames[0]!.shape, true) === want ? [{ frames: frames.length, words }] : [];
      });
      const counts = records.map((each) => each.frames);
      assert.ok(counts.length > 0, `${one.file} ${one.power}: a record sends ${step.command}`);
      // A device that holds one command for two different times, the Knoll's toggle at 800 and 500 ms, has
      // a record for each: the longer hold takes the record with more frames.
      const holds = [...new Set(Object.values(driving.power!).flatMap((steps) => (Array.isArray(steps) ? steps : []))
        .flatMap((each) => (each.kind === 'send' && each.command === step.command && each.holdMs !== undefined ? [each.holdMs] : [])))]
        .sort((x, y) => y - x);
      const held = [...new Set(counts)].sort((x, y) => y - x)[holds.indexOf(step.holdMs!)]!;
      for (const bit of ['shortest', 'mean', 'longest'] as const) if (statedFrames(family, step.holdMs!, bit) === held) fits[bit] += 1;
      if (statedFrames(family, step.holdMs!, 'mean', false) === held) fits.nolead += 1;
      assert.equal(statedFrames(family, step.holdMs!, 'mean'), held, `${one.file} ${one.power} ${family}`);
      // The library's count, from the generated table and the code's own slots, against this test's own
      // reading of the raw definition: two derivations that share nothing but the archive.
      assert.equal(longPressFramesOfStatedCode(command.keycode, step.holdMs!), held, `${one.file} ${one.power} library`);
      // And the block itself, word for word against the record Logitech's compiler wrote, terminator
      // included. A family with no measured press block is refused rather than built.
      const block = longPressBlockOfStatedCode(command.keycode, step.holdMs!);
      if (block === undefined) refused.push(`${one.file} ${family}`);
      else {
        const built = [...compiledBlockWords(block).map((w) => (w.mark ? IR_PULSE_MARK : 0) | w.microseconds), 0];
        assert.ok(records.some((each) => each.frames === held && each.words.length === built.length
          && each.words.every((w, i) => w === built[i])), `${one.file} ${one.power}: the composed held block is the compiled one`);
        rebuilt += 1;
      }
      seen.push(`${one.file} ${one.power} ${step.holdMs} ${held}`);
      matched.push(counts.length);
    }
    // One record per code except where the device's ordinary press of the same code has no held block
    // either: the Barco's, the Knoll's two, the Mivar's power on and the 25DT60H's.
    assert.deepEqual(matched, [2, 1, 1, 1, 1, 1, 1, 1, 2, 2, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2]);
    assert.deepEqual(seen, [
      '6300 off 15000 130', 'DLA-HD10KU on 5000 111', 'DLA-HD10KU off 5000 111', 'TX-P42GT30E on 1000 7', 'TX-P42GT30E off 1000 7',
      'TX-29AK40F toggle 300 3', 'TX-P42GT30E on 1000 7', 'TX-P42GT30E off 1000 7', 'HDP-1100 on 800 8', 'HDP-1100 off 500 5',
      'DEH-P47DH toggle 2000 23', '14_M3_TVD on 1000 9', '14_M3_TVD off 2000 17', 'DSI-4400 toggle 500 7',
      '2300MP toggle 2000 19', 'TX-P42GT30E on 1000 7', 'TX-P42GT30E off 1000 7', 'TX-28A1U toggle 1500 14',
      'TH-42PA30 on 1500 11', 'TH-42PA30 off 1500 11', 'SP2717T toggle 1000 7', 'CS-29FJ20S toggle 1500 11',
      'TX-D37LT84F on 2500 18', 'TX-D37LT84F off 1500 11', 'KE-50MR1E on 1000 23', 'KE-50MR1E off 1000 23', '25DT60H on 1500 13',
    ]);
    assert.deepEqual(fits, { shortest: 12, mean: 27, longest: 18, nolead: 25 });
    // The Technics family is one of those whose definition does not state how many copies a press sends,
    // so the table holds no press block for it to build from.
    assert.equal(rebuilt, 26);
    assert.deepEqual(refused, ['TX-28A1U Technics 22 Bit']);
  });
