/**
 * **The number a record's code states, read back through the rhythm table where the code is biphase**, `recordNumber`
 * and `biphaseNumber` in `src/infrared/stated.ts`: what a takeover holds a chosen catalogue device against, requirement
 * R83.
 *
 * **What was wrong.** A takeover read a code's number with `irFrame` alone, which reads a code whose bit is the length
 * of a flash or a pause. A biphase family's bit is where the flash sits in its cell, so its codes read as no number at
 * all, and a device of such a family could be held against no choice and its commands named by none. On Logitech's
 * compiles of a Harmony One holding a Motorola vip 1853 set top box, whose catalogue codes are all
 * `Kreatel IP 22 Bit`, 1 of the box's 57 codes read, and 1 of 59 in another compile: the one code a person had taught
 * the remote, a pulse distance code.
 *
 * **What the stored codes are.** The archive's definition of `Kreatel IP 22 Bit` states one segment, a mark and a
 * space of 320 as its header and 22 biphase bits, sent at 56.3 kHz, with a start sequence of the keycode's first number
 * and a repeat sequence of its second: `(0x12800E)(0x12810E)()` is the vip 1853's 7. The box's records hold that: the
 * first frame of every record's first block is the first number. `biphaseFrames` reads it as 23 bits, the header pair
 * taken for a leading set bit, which is the width `reference/infrared/frames.md` already recorded, and on
 * `Microsoft 30 Bit` and `Philips RC5 13 Bit Toggle` as the complement of the number, since those take a mark in the
 * second half of a cell for a set bit.
 *
 * **The reading.** The rhythm table states each biphase family's lead in as the intervals a record stores and its
 * polarity as `setIsMark`, so the width is what is left of the frame once the row's lead in is taken off and the value
 * is the reading turned the row's way up and cut to that width; the row's own encoder then has to give the frame back
 * interval for interval up to the gap that ends it. The encoder is the one every build of a biphase code goes through,
 * `pulsesOfBiphaseFrame`, so the reading and the building are one derivation.
 *
 * **Why the numbers can be believed: the catalogue is the other end.** The box's 56 biphase codes read as 36 numbers,
 * and those are exactly the 36 numbers the vip 1853's code set states first, read from the archive's files and not
 * from the remote; none reads as a number a keycode states second. The Microsoft Media Player of the same compile, a
 * `Microsoft 30 Bit` device of the other polarity, reads 65 of 65 as 54 numbers, exactly the 54 of the Microsoft
 * MS-1039's code set. Over every distinct configuration in the lab, measured outside the suite since the lab moves,
 * 4051 records came to read as a number, 2972 of `Kreatel IP 22 Bit`, 794 of `Microsoft 30 Bit` and 285 of
 * `Philips RC5 13 Bit Toggle`, on 82 device groups of 73 configurations, and the archive's code index found every new
 * number of each group in the code set that holds most of the group's numbers, 36 of 36, 54 of 54, 46 of 46 and
 * alike, the runner up often holding as many, a neighbouring model of the same range.
 *
 * **What still reads as no number**, measured the same way: 168 records that `Magnavox 13 Bit` and `Philips 13 Bit`
 * render alike at complementary numbers, refused as `irFrame` refuses a record that reads both ways; and 758 records
 * of the carrier `Philips RC6` and `Philips RC5Ex` share, which the reading does not reach: an RC-6 frame's double
 * width trailer bit is not a cell of one width, and an RC5Ex code is two parts with a separator inside it. Neither is
 * what this file claims.
 *
 * **Sources checked before the work**: `reference/infrared/frames.md` and `sending.md`, the archive's protocol
 * definition of `Kreatel IP 22 Bit`, and the archive sections on biphase reading, 162 and 266. Logitech's client holds
 * the definition's shape, its protocol, segment and payload classes, and no reader of a stored code at all, since their
 * service compiles; so nothing of theirs answers this.
 *
 * **Which models**: the Harmony One compiles above; the reading is the codec's own and takes no model, and the lab
 * measurement found the same families read on Harmony 600, 650, 700, 300, 350, 885 and 785 configurations.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { IR_ARCHIVE_SAMPLE, needing, require_, skipUnless, skipWithoutIrArchiveSample } from '@freeharmony-sdk/lab';

import { keycodeNumbers } from '../../src/catalogue/catalogue.ts';
import { catalogueCommands, catalogueDevice } from '../../src/catalogue/catalogue.node.ts';
import { payloadOf } from '../../src/container/ezhex.ts';
import { parse, type Container } from '../../src/container/gspm.ts';
import { irGroups } from '../../src/infrared/ir.ts';
import { irFrame, type Pulse } from '../../src/infrared/irframe.ts';
import { biphaseNumber, pulsesOfStatedCode, recordNumber } from '../../src/infrared/stated.ts';
import { devices } from '../../src/inventory/inventory.ts';

/** How the records of one device of a configuration read: by `irFrame`, by the biphase reading, or as nothing. */
function readings(c: Container, name: string) {

  const group = devices(c).find((one) => one.name === name)!.group!;
  const byFrame: string[] = [];
  const byBiphase = new Set<string>();
  let biphase = 0;
  let none = 0;

  for (const address of irGroups(c)![group]!.addresses) {

    const number = recordNumber(c, address)?.toString(16);

    if (number === undefined) {
      none += 1;
    } else if (irFrame(c, address) !== undefined) {
      byFrame.push(number);
    } else {
      biphase += 1;
      byBiphase.add(number);
    }

  }

  return {
    byFrame,
    byBiphase,
    biphase,
    none,
  };

}

/** The numbers a device of the archive sample states, the first of each keycode and the second, each once. */
function statedNumbers(slug: string, file: string) {

  const device = catalogueDevice(IR_ARCHIVE_SAMPLE!, slug, file);
  const commands = catalogueCommands(IR_ARCHIVE_SAMPLE!, device.codeset!);
  const first = new Set(commands.map((one) => keycodeNumbers(one.keycode)[0]!));
  const second = new Set(commands.flatMap((one) => keycodeNumbers(one.keycode).slice(1)));

  return { first, second };

}

for (const [name, records] of [['one_steps_config', 57], ['one_config', 59]] as const) {
  test(`${name}: the Motorola box's codes read as the numbers its keycodes state first, all ${records - 1} of its biphase codes, and the one code a person taught it as its own`, needing(skipUnless(name), skipWithoutIrArchiveSample()), () => {

    const c = parse(payloadOf(require_(name)));
    const read = readings(c, 'KPN');
    const stated = statedNumbers('Motorola', 'vip_1853');

    // Every code reads: one as a pulse distance frame, the rest through the rhythm table.
    assert.deepEqual([read.byFrame.length, read.biphase, read.none], [1, records - 1, 0]);

    // The biphase codes' numbers are the code set's first numbers exactly, and none is a second one.
    assert.deepEqual([...read.byBiphase].sort(), [...stated.first].sort());
    assert.equal(stated.first.size, 36);
    assert.deepEqual([...read.byBiphase].filter((one) => stated.second.has(one)), []);

    // The taught code is no command of the catalogue's.
    assert.deepEqual(read.byFrame, ['2a4c028e34b8']);
    assert.equal(stated.first.has('2a4c028e34b8') || stated.second.has('2a4c028e34b8'), false);

  });
}

test('one_steps_config: the Microsoft Media Player, a biphase family of the other polarity, reads 65 of 65 codes as the 54 numbers of its code set', needing(skipUnless('one_steps_config'), skipWithoutIrArchiveSample()), () => {

  const c = parse(payloadOf(require_('one_steps_config')));
  const read = readings(c, 'Microsoft_Media_Player');
  const stated = statedNumbers('Microsoft', 'MS-1039');

  assert.deepEqual([read.byFrame.length, read.biphase, read.none, read.byBiphase.size], [0, 65, 0, 54]);
  assert.deepEqual([...read.byBiphase].sort(), [...stated.first].sort());
  assert.equal(stated.second.size, 0);

});

/** A code of a family rendered by the table, behind a leading gap as a record opens and closed by one. */
function stored(family: string, bits: number, value: bigint, periodNs: number): Pulse[] {

  const frame = pulsesOfStatedCode(
    family,
    bits,
    value,
    periodNs,
  )!;

  return [
    { mark: false, us: 32767 },
    { mark: false, us: 17233 },
    ...frame,
    { mark: false, us: 32767 },
  ];

}

test('a biphase frame reads back as the number it was built from, whichever half of a cell its family takes for a set bit', () => {

  assert.equal(biphaseNumber(stored('Kreatel IP 22 Bit', 22, 0x12800en, 17761), 17761), 0x12800en);
  assert.equal(biphaseNumber(stored('Philips RC5 13 Bit Toggle', 13, 0x1d6en, 27777), 27777), 0x1d6en);
  assert.equal(biphaseNumber(stored('Microsoft 30 Bit', 30, 0x37ff0b2fn, 27624), 27624), 0x37ff0b2fn);

});

test('a biphase frame reads as no number at another carrier, cut short at a separator, or where two families render it as two numbers', () => {

  const kreatel = stored('Kreatel IP 22 Bit', 22, 0x12800en, 17761);

  // No biphase row of the table sits at 38 kHz with this half cell, so nothing renders it.
  assert.equal(biphaseNumber(kreatel, 26315), undefined);

  // A frame that runs on past the cells its row has room for, through a short silence, is not one frame of the row.
  const run = [
    ...kreatel.slice(0, -1),
    { mark: false, us: 3500 },
    ...kreatel.slice(2),
  ];
  assert.equal(biphaseNumber(run, 17761), undefined);

  // `Magnavox 13 Bit` and `Philips 13 Bit` share their half cell, lead in and carrier and differ in polarity, so a code
  // of either renders under both at complementary numbers, and which it is is the catalogue's to say.
  assert.equal(biphaseNumber(stored('Magnavox 13 Bit', 13, 0x1234n, 26315), 26315), undefined);

});

test('the catalogue sample holds the two code sets read above', needing(skipWithoutIrArchiveSample()), () => {

  // The two devices by their files, so a change of the sample shows here and not as a silent skip above.
  assert.equal(catalogueDevice(IR_ARCHIVE_SAMPLE!, 'Motorola', 'vip_1853').codeset, 'codesets/8c/8c9621eb2ce7d014.json');
  assert.equal(catalogueDevice(IR_ARCHIVE_SAMPLE!, 'Microsoft', 'MS-1039').codeset, 'codesets/94/94394ce9538f4c6a.json');

});
