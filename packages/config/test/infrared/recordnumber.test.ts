/**
 * **The number a record's code states, read back through the rhythm table's own encoders**, `recordNumber`,
 * `recordKey`, `codeReadings`, `biphaseNumber` and `keycodeKeys` in `src/infrared/stated.ts`: what a takeover holds a
 * chosen catalogue device against, requirement R83.
 *
 * **Why a reader of lengths is not enough.** `irFrame` reads a code whose bit is the length of a flash or a pause. A
 * biphase family's bit is where the flash sits in its cell, so a reader of lengths reads its codes as no number, and a
 * device of such a family could be held against no choice and its commands named by none. On Logitech's compiles of a
 * Harmony One holding a Motorola vip 1853 set top box, whose catalogue codes are all `Kreatel IP 22 Bit`, the frame
 * reader reads 1 of the box's 57 codes, and 1 of 59 in another compile: the one code a person had taught the remote, a
 * pulse distance code.
 *
 * **What the stored codes are.** The archive's definition of `Kreatel IP 22 Bit` states one segment, a mark and a
 * space of 320 as its header and 22 biphase bits, sent at 56.3 kHz, with a start sequence of the keycode's first number
 * and a repeat sequence of its second: `(0x12800E)(0x12810E)()` is the vip 1853's 7. The box's records hold that: the
 * first frame of every record's first block is the first number. `biphaseFrames` reads it as 23 bits, the header pair
 * taken for a leading set bit, and on `Microsoft 30 Bit` and `Philips RC5 13 Bit Toggle` as the complement of the
 * number, since those take a mark in the second half of a cell for a set bit.
 *
 * **The reading.** The rhythm table states each biphase family's lead in as the intervals a record stores and its
 * polarity as `setIsMark`. So a row reads a frame by matching its lead in word for word and taking each later pair of
 * words as a cell of its two half cells, and the row's own encoder then has to give the frame back interval for
 * interval up to the gap that ends it. The encoder is the one every build of the code goes through, so the reading and
 * the building are one derivation. Matching the lead in rather than reading the half cells first is what reaches
 * `Microsoft 36 Bit` and `Microsoft 29 Bit`, whose lead in mark is nine half cells long, past what `biphaseFrames`
 * takes for a half cell train.
 *
 * **A code sent in several fields reads as its fields.** The archive states `Philips Hurd 16 Bit LongToggle` as a
 * leader of 2662 and 870, four cells of 468 and 433, one toggle cell of 867 and sixteen cells of 440 and 457 at 36
 * kHz, an RC-6 shaped frame whose toggle cell is twice the width of the rest, and its keycodes as three fields,
 * `(0x7_1x0_2xFFFF)`; `Philips RC5Ex` as `(900u,Code0A:1,T:1,Code0B:5,-3515u,Code1:12,^95700u)`, two parts with a
 * silence of 3515 microseconds inside the code, and its keycodes as two, `(0x10_1x5C4)`. Neither field alone names a
 * command. The table holds the first as the long toggle row and the second as a biphase row with a second rhythm, so
 * a record reads through the row's block up to its first gap, each copy a field, and the fields together are the key,
 * written as `fieldsKey` writes them on both sides.
 *
 * **Two families that read one code as two numbers key it as both.** `Magnavox 13 Bit` and `Philips 13 Bit` share
 * their half cell, lead in, carrier and the gap after the frame and differ only in polarity, so a code of either reads
 * under both at complementary numbers and nothing in the record says which. The key holds both readings, and
 * `keycodeKeys` renders a keycode of either family and reads it back the same way, so a chosen device holds the code
 * exactly where its own family states it.
 *
 * **A code sent as two frames reads as both.** Logitech's Pioneer families send a code as two frames of 32 bits, a
 * first that many commands of one device share and a second per command, and write its keycode as the pair,
 * `(0xC53A9966_0xF50A5DA2)`, or as two slots, `(0xC53A9966)(0xF50A5DA2)`. Read by its first frame alone every such
 * command keyed as the shared number, so a chosen device could not tell them apart: on Logitech's compile of a Pioneer
 * DVD player, 40 codes keyed as one number. The block's frames are read segment by segment at the first frame's width,
 * and a block that repeats two distinct frames reads as both; `keycodeKeys` renders the keycode's block through its
 * family's row and reads it back the same way, so the 40 codes are 39 keys, every one a key of the Pioneer DV-37's code
 * set. Sharp's second frame, the first with its low bits inverted, says nothing the first does not, and keeps the first
 * as the key, as its keycode's first number is.
 *
 * **A code written out as identical copies keys as the one copy.** The archive writes 189 commands, over twelve
 * families, as one code several times over, `(0x144C_0x144C_0x144C)` or a long toggle's three fields three times, and
 * a configuration Logitech compiled from them stores the code once, so its record reads as the copy's number; both key
 * readers read such a keycode as the copy, `keycodeOfOneCopy`. Before, neither keyed it at all, so a Philips
 * amplifier's inputs and standby looked absent from its own code set, `packages/config/test/recipe/takeover.test.ts`.
 * Copies that differ, a Sharp pair or a run with words between its values, are read as before.
 *
 * **A Harmony 525's record reads once its body is expanded.** Its records are class 5, a body of indices into a table
 * of short pulse blocks, `reference/config-format/infrared-records.md`, and a reader of class 1 words read nothing
 * there; `irSentWords` spells the words out the way the remote's player sends them, so the same readers read them.
 *
 * **Why the numbers can be believed: the catalogue is the other end.** The box's 56 biphase codes read as 36 numbers,
 * and those are exactly the 36 numbers the vip 1853's code set states first, read from the archive's files and not
 * from the remote; none reads as a number a keycode states second. The Microsoft Media Player of the same compile, a
 * `Microsoft 30 Bit` device of the other polarity, reads 65 of 65 as 54 numbers, exactly the 54 of the Microsoft
 * MS-1039's code set. Logitech's compile of a Yamaha DVD player of the long toggle family reads 46 of 46 as fields the
 * Yamaha DVD-S501's code set holds, 44 of 44, and a Barco 6300's and a Samsung TV's codes, which the two 13 bit
 * families read both ways, are held by the chosen device under its own family, `takeover.test.ts`.
 *
 * **Measured outside the suite**, since the lab moves, by `bin/infraredcensus.ts`, `make infrared-census`, over the
 * lab's registered image table, `IMAGES` in `packages/lab`, every image present whose payload parses as a container
 * and holds an infrared table, each container once by the SHA-256 of its payload. On 27 November 2026 that was 169
 * containers and 70000 records, of which 69939 read: 67005 as one number, 1492 as fields, 1072 as two frames and 370
 * as both readings of the two 13 bit families. The 1072 read as 795 keys, counted once per container, whose first
 * frames are 77 numbers; read by the first frame alone they were 1072 more codes as one number. Every one of the 1618
 * records of the Harmony 525, 515 and 555 configurations reads.
 *
 * **A code whose bit is a pause's length reads through its family's row where the frame reader reads it no way.** Two
 * kinds of code reached no reading before that route, 420 records of the lab measurement: a code whose bits are all
 * one value, which has one pause length where the frame reader needs two to tell a set bit from a clear one, a
 * television's `Logitech 24 Bit` code of 24 clear bits in compiles for the Harmony 600, 650, 665 and 700 and a set top
 * box's two `JerroldO1 16 Bit` codes of 16 on a Harmony One; and a family whose pauses run past the 8000 microseconds
 * the frame reader closes a frame on, a Thomson television's `Short 11 Bit 2` at 44 kHz and another's
 * `Videocrypt 11 Bit Toggle` at 33 kHz, in Harmony One compiles of Logitech's, and a lighting controller's
 * `Intertechno 24 Bit` on a Harmony 885, whose flash rides with its bit. The row reads the cells at its two pause
 * lengths and its own encoder, `pulsesOfFrame`, has to give the frame back interval for interval, closed by the row's
 * flash. The row's polarity is the reading's: `Short 11 Bit 2` sends a set bit as the shorter pause, and its 42 codes
 * read as the 26 numbers of their code set, none as a complement; the Videocrypt television's 32 as the 19 of the
 * Thomson 28DG57H's; the 885's 50 as 50 numbers one code set of `Intertechno 24 Bit` holds, measured against the whole
 * archive outside the suite. The all clear codes read as 0, the number Logitech's analyser states for the television's.
 *
 * **A code sent as fields of other widths reads as its fields.** `Samsung 16 and 20 Bit` sends a frame of 16 bits, a
 * separator of 495 and 4495 microseconds and a frame of 20 bits; `Samsung 38 Bit` one value in sections of 17 and 21
 * bits, each section's last bit carried by the pause after it, 4470 microseconds and the closing silence. The frame
 * reader, reading up to a gap, read either as one frame of 37 bits through the separator, whose pause was its one set
 * bit and every set bit read as clear, so every code of such a device read as one number, `100000`: 417 records of the
 * lab measurement, two Samsung DVD players on a Harmony One compile, 46 and 35, and a PVR on Harmony 885 and 785
 * configurations, 42 each. The rows read them as their two fields, each held to the row's own encoder, and the catalogue
 * states such a code as its fields, `(0x0400_1xE24DB)`; the frame reader's reading gives way where it runs past the
 * first field a row reads. The two players read as the 39 and 33 keys of the BD-D5100's and the BDC8000's code sets.
 *
 * **What still reads no way**, measured the same way after it: 61 records, 47 on four Harmony 880 configurations, 8 on
 * four Harmony 890 ones and 6 on two Harmony 700 compiles, none on a Harmony One, 600, 650, 665, 300 or 350. The 700's are
 * a Roku's Netflix, sent at 39.3 kHz as eight cells and a pause before the frame `Roku 32 Bit 1` states for it, and a
 * television's two codes of repeat frames alone, asserted below. The figures are of that moment; the script gives
 * today's, and this test asserts the configurations below.
 *
 * **Sources**: `reference/infrared/frames.md`, `sending.md` and `reference/config-format/infrared-records.md`, the
 * archive's protocol definitions of the families named above, and the archive sections on biphase reading, 162 and 266.
 * Logitech's client holds the definition's shape, its protocol, segment and payload classes, and no reader of a stored
 * code, since their service compiles; so nothing of theirs answers this.
 *
 * **Which models**: the readings take no model. The configurations named below are of the Harmony One, 525, 515, 555,
 * 650, 700, 350 and 885; the lab measurement found the same families on Harmony 600, 665, 300 and 785 configurations.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { IR_ARCHIVE_SAMPLE, needing, require_, skipUnless, skipWithoutIrArchiveSample } from '@freeharmony-sdk/lab';

import { keycodeFrameKey, keycodeNumbers, keycodeOfOneCopy } from '../../src/catalogue/catalogue.ts';
import { archiveAt, catalogueCommands, catalogueDevice, codeIndex } from '../../src/catalogue/catalogue.node.ts';
import { waveformOfArchiveCommand } from '../../src/catalogue/archive.ts';
import { archiveProtocolsByName } from '../../src/compose/cataloguecodes.ts';
import { payloadOf } from '../../src/container/ezhex.ts';
import { parse, type Container } from '../../src/container/gspm.ts';
import { irBlockWords, irCarrier, irGroups, irHeaderPointers, irSentWords } from '../../src/infrared/ir.ts';
import { pulsesOfWords } from '../../src/infrared/irda.ts';
import { framesOfPulses, irFrame, type Pulse } from '../../src/infrared/irframe.ts';
import {
  biphaseNumber,
  blockOfStatedCode,
  codeReadings,
  keycodeKeys,
  keycodeReadingKinds,
  pulsesOfStatedCode,
  readingKey,
  readingKinds,
  recordKey,
  recordNumber,
  statedCode,
  statedProtocol,
} from '../../src/infrared/stated.ts';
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

test('a biphase frame whose lead in mark is nine half cells long reads back as the number it was built from, and at another carrier as none', () => {

  // `Microsoft 36 Bit` opens on a mark of 2795 against a half cell of 303, which no reading of half cells takes.
  const code = stored('Microsoft 36 Bit', 36, 0x80f0f00ffn, 27777);

  assert.equal(biphaseNumber(code, 27777), 0x80f0f00ffn);
  assert.equal(readingKey(codeReadings(code, 27777)), '80f0f00ff');
  assert.equal(biphaseNumber(code, 26315), undefined);

});

/** A stated code's first block as a record stores it, behind a leading gap, through the rhythm table's own encoder. */
function storedBlock(
  keycode: string,
  widths: readonly number[] | undefined,
  which: 'once' | 'held',
): Pulse[] {

  const read = statedCode(keycode, widths === undefined ? {} : { widths })!;
  const block = blockOfStatedCode(
    read,
    27777,
    which,
  )!;

  return [{ mark: false, us: 32767 }, ...block];

}

test('a code stated in fields reads back as its fields, keyed as its keycode is: the long toggle row, RC5Ex in two parts and Philips 16 Bit LongToggle in three rhythms', () => {

  const cases = [
    ['G:Philips Hurd 16 Bit LongToggle:()(0x7_1x0_2xFFFE)()', undefined, 'once', '7_0_fffe'],
    ['G:Philips RC5Ex:()(0x10_1x5C4)()', [7, 12], 'held', '10_5c4'],
    ['G:Philips 16 Bit LongToggle:()(0x7_1x0_2xFB7A)()', [4, 1, 16], 'held', '7_0_fb7a'],
  ] as const;

  for (const [keycode, widths, which, key] of cases) {
    const code = storedBlock(keycode, widths, which);
    assert.equal(readingKey(codeReadings(code, 27777)), key, keycode);
    assert.deepEqual(keycodeNumbers(keycode), [key], keycode);
    assert.equal(biphaseNumber(code, 27777), undefined, `${keycode} is no one number`);
  }

});

test('a code stated in fields reads as nothing where its separator or its toggle cell is not the family\'s', () => {

  // The same RC5Ex code with the silence between its parts at 3600 microseconds, `Philips RC6`'s, and no row's.
  const rc5ex = storedBlock('G:Philips RC5Ex:()(0x10_1x5C4)()', [7, 12], 'held');
  const separator = rc5ex.findIndex((one) => !one.mark && one.us === 3515);
  const moved = rc5ex.map((one, at) => (at === separator ? { mark: false, us: 3600 } : one));

  assert.equal(readingKey(codeReadings(rc5ex, 27777)), '10_5c4');
  assert.deepEqual(codeReadings(moved, 27777), []);

  // The long toggle code with one half of its toggle cell a microsecond long.
  const hurd = storedBlock('G:Philips Hurd 16 Bit LongToggle:()(0x7_1x0_2xFFFE)()', undefined, 'once');
  const toggle = hurd.findIndex((one) => one.us === 867);
  const stretched = hurd.map((one, at) => (at === toggle ? { mark: one.mark, us: 868 } : one));

  assert.deepEqual(codeReadings(stretched, 27777), []);

});

test('a code two families read as complementary numbers keys as both readings, and a keycode of either family keys it the same', () => {

  const code = stored('Magnavox 13 Bit', 13, 0x1234n, 26315);
  const both = 'Magnavox 13 Bit:1234|Philips 13 Bit:dcb';

  assert.deepEqual(codeReadings(code, 26315), [
    { family: 'Magnavox 13 Bit', values: [0x1234n] },
    { family: 'Philips 13 Bit', values: [0xdcbn] },
  ]);
  assert.equal(readingKey(codeReadings(code, 26315)), both);

  // Each family's keycode for this code keys it as both readings, beside its own number.
  assert.deepEqual(keycodeKeys('G:Magnavox 13 Bit:()(0x1234)()'), ['1234', both]);
  assert.deepEqual(keycodeKeys('G:Philips 13 Bit:()(0x0DCB)()'), ['dcb', both]);

  // The neighbouring code, and a family no other reads, key nothing of the kind.
  assert.equal(keycodeKeys('G:Magnavox 13 Bit:()(0x1235)()').includes(both), false);
  assert.deepEqual(keycodeKeys('G:Kreatel IP 22 Bit:()(0x12800E)(0x12810E)()'), ['12800e', '12810e']);

});

test('a code written out as identical copies keys as the one copy, by both key readers, and copies that differ are read as before', () => {

  // The Philips amplifier's standby, and an input of its long toggle family, as the archive writes them.
  const standby = 'G:Philips 13 Bit:()(0x144C_0x144C_0x144C)():3';
  const input = 'G:Philips Hurd 16 Bit LongToggle:()(0x7_1x0_2xD8C0_0x7_1x0_2xD8C0_0x7_1x0_2xD8C0)():3';

  assert.equal(keycodeOfOneCopy(standby), 'G:Philips 13 Bit:()(0x144C)():3');
  assert.deepEqual(keycodeNumbers(standby), ['144c']);
  assert.deepEqual(keycodeKeys(standby), keycodeKeys('G:Philips 13 Bit:()(0x144C)():3'));
  assert.deepEqual(keycodeKeys(standby), ['144c', 'Magnavox 13 Bit:bb3|Philips 13 Bit:144c']);
  assert.deepEqual(keycodeNumbers(input), ['7_0_d8c0']);

  // The control: a Sharp pair keeps its first number, three copies that differ and a run ending in a word are left.
  assert.deepEqual(keycodeNumbers('G:Sharp 15 Bit:()(0x2178_0x2287)()'), ['2178']);
  assert.equal(keycodeOfOneCopy('G:Philips 13 Bit:()(0x144C_0x144C_0x144D)()'), 'G:Philips 13 Bit:()(0x144C_0x144C_0x144D)()');
  assert.deepEqual(keycodeNumbers('G:Philips 13 Bit:()(0x144C_0x144C_0x144D)()'), []);
  assert.deepEqual(keycodeNumbers('G:Airwell 34 Bit:()(0x250080002_0x250080002_0x250080002_Finish)()'), []);

});

test('a code sent as two frames keys as both, as its keycode does, where its first frame is one many commands share', () => {

  const shared = 'G:Pioneer 32 Bit Dual:()(0xC53A9966_0xF50A5DA2)():3';
  const other = 'G:Pioneer 32 Bit Dual:()(0xC53A9966_0xF50A659A)():3';
  const once = 'G:Pioneer 32 Bit 2:(0xC53A9966)(0xF50A5DA2)():3';

  // The rhythm table's row sends the pair alternating, `Pioneer 32 Bit 2` the first once and the second after it.
  for (const keycode of [shared, other, once]) {

    const block = [{ mark: false, us: 32767 }, ...blockOfStatedCode(keycode, 25000)!];
    const key = readingKey(codeReadings(block, 25000));

    assert.equal(keycodeKeys(keycode).length, 1);
    assert.equal(keycodeKeys(keycode)[0], key);

  }

  assert.deepEqual(keycodeKeys(shared), ['c53a9966_f50a5da2']);
  assert.deepEqual(keycodeKeys(other), ['c53a9966_f50a659a']);
  assert.deepEqual(keycodeKeys(once), keycodeKeys(shared));

  // The control: the first number the two commands share is no key of either.
  assert.deepEqual(keycodeNumbers(shared), keycodeNumbers(other));
  assert.equal(keycodeKeys(shared).includes(keycodeNumbers(shared)[0]!), false);

});

test('a block keeps its first frame\'s reading where its second is the first inverted or where it holds more than two, and reads as both where each of two goes once', () => {

  // Sharp's copy is its first frame with the low bits inverted, and Logitech writes it as the pair whose first number is
  // the command.
  const sharp = 'G:Sharp 15 Bit 2:()(0x2178_0x2287)():3';
  const sharpBlock = [{ mark: false, us: 32767 }, ...blockOfStatedCode(sharp, 27027)!];

  assert.equal(codeReadings(sharpBlock, 27027)[0]!.values.length, 1);
  assert.deepEqual(keycodeKeys(sharp), ['2178']);

  // Two frames each sent once, then three different frames each sent twice. A frame is the first copy of the block
  // `Pioneer 32 Bit` sends for it, up to and with the gap after it: the header, 32 bits, the closing flash and the gap.
  const frame = (value: bigint): Pulse[] => {
    const block = blockOfStatedCode(`G:Pioneer 32 Bit:()(0x${value.toString(16)})():3`, 25000)!;
    return block.slice(0, block.findIndex((one) => one.us === 25220) + 1);
  };
  const lead = { mark: false, us: 32767 };

  const eachOnce = [lead, ...frame(0xa55a7a85n), ...frame(0xa55a10efn)];
  const three = [0xa55a7a85n, 0xa55a10efn, 0xa55ae01fn].flatMap((one) => [...frame(one), ...frame(one)]);

  assert.deepEqual(codeReadings(eachOnce, 25000), [{ values: [0xa55a7a85n, 0xa55a10efn] }]);
  assert.deepEqual(codeReadings([lead, ...three], 25000), [{ values: [0xa55a7a85n] }]);

  // And a pair that repeats reads as both.
  const pair = [lead, ...frame(0xa55a7a85n), ...frame(0xa55a10efn), ...frame(0xa55a7a85n), ...frame(0xa55a10efn)];

  assert.deepEqual(codeReadings(pair, 25000), [{ values: [0xa55a7a85n, 0xa55a10efn] }]);

});

// `Roku 32 Bit 1` states its code as a start frame and a repeat frame, as `Pioneer 32 Bit 2` does. Logitech's compiles
// of a Roku for the Harmony 700 send each frame once, a press at a count of 1, and the catalogue's Roku LT states 3, so
// a build of it sends the repeat frame three times. The two send the same two frames, so they key alike, and as the
// keycode does, and the archive's index holds the code under that key, so a takeover can still choose the device.
test('a Roku code keys as both its frames whether its repeat frame goes once, as Logitech\'s compiles send it, or three times, as its keycode does and the index holds it',
  skipWithoutIrArchiveSample(), () => {

    const keycode = 'G:Roku 32 Bit 1:(0x574308F7)(0x574309F6)():3';
    const protocol = archiveProtocolsByName(archiveAt(IR_ARCHIVE_SAMPLE!)).get('Roku 32 Bit 1')!;
    const lead = { mark: false, us: 32767 };
    const pressed = (repeats: number): string | undefined => {

      const built = waveformOfArchiveCommand(protocol, keycode, { repeats, asStored: true });
      assert.ok(!('refusal' in built), `a press at ${repeats}`);

      return readingKey(codeReadings([lead, ...built.once], Math.round(1e9 / protocol.carrierHz)));

    };

    assert.equal(pressed(1), '574308f7_574309f6');
    assert.equal(pressed(3), '574308f7_574309f6');
    assert.equal(keycodeFrameKey(keycode), '574308f7_574309f6');
    assert.ok(keycodeKeys(keycode).includes('574308f7_574309f6'));
    assert.ok(codeIndex(IR_ARCHIVE_SAMPLE!).get('574308f7_574309f6')?.includes('codesets/5a/5a02215818c89cb0.json'));

    // The control: Sharp's inverted copy, a single number and a code of fields state no two frames.
    assert.equal(keycodeFrameKey('G:Sharp 15 Bit 2:()(0x2178_0x2287)():3'), undefined);
    assert.equal(keycodeFrameKey('G:NEC1 32 Bit:(0x20DF10EF)():1'), undefined);
    assert.equal(keycodeFrameKey('G:Philips RC5Ex:(0x10_1x5C4):1'), undefined);
    assert.equal(keycodeFrameKey('G:Pioneer 32 Bit Dual:()(0xC53A9966_0xF50A5DA2)():3'), 'c53a9966_f50a5da2');
  });

test('compiled_protocols: the Pioneer DVD player\'s codes sent as two frames read as both, 39 keys where their first frames are one number, every one a key of the Pioneer DV-37\'s code set', needing(skipUnless('compiled_protocols'), skipWithoutIrArchiveSample()), () => {

  const c = parse(payloadOf(require_('compiled_protocols')));
  const group = devices(c).find((one) => one.name === 'Pioneer_DVD')!.group!;
  const commands = catalogueCommands(IR_ARCHIVE_SAMPLE!, catalogueDevice(IR_ARCHIVE_SAMPLE!, 'Pioneer', 'DV-37').codeset!);
  const held = new Set(commands.flatMap((one) => keycodeKeys(one.keycode)));
  const keys = new Set<string>();
  const firsts = new Set<bigint>();
  let records = 0;

  for (const address of irGroups(c)![group]!.addresses) {

    const words = irSentWords(c, address, irHeaderPointers(c, address)[0]!)!;
    const read = codeReadings(pulsesOfWords(words), irCarrier(c, address)?.periodNs);

    if (read[0]?.values.length !== 2) continue;

    records += 1;
    keys.add(recordKey(c, address)!);
    firsts.add(read[0].values[0]!);

  }

  assert.equal(records, 40);
  assert.equal(keys.size, 39);
  assert.deepEqual([...firsts], [0xc53a9966n]);
  assert.deepEqual([...keys].filter((one) => !held.has(one)), []);

});

/**
 * A code of a family whose bit is a pause's length, rendered by the table and closed by its row's flash, behind a
 * leading gap and followed by one, as a record stores it.
 */
function storedFrame(family: string, bits: number, value: bigint, periodNs: number): Pulse[] {

  const frame = pulsesOfStatedCode(
    family,
    bits,
    value,
    periodNs,
  )!;

  return [
    { mark: false, us: 32767 },
    ...frame,
    { mark: true, us: statedProtocol(family, periodNs)!.flat! },
    { mark: false, us: 50001 },
  ];

}

test('a code whose bit is a pause\'s length reads through its row where the frame reader reads it no way: all its bits one value, or pauses past the frame reader\'s gap, each as the number Logitech states', () => {

  // 24 clear bits have one pause length, which the frame reader needs two of; `Logitech 32 Bit` has the same rhythm
  // and states no other width, so it reads the code at the same number.
  const logitech = codeReadings(storedFrame('Logitech 24 Bit', 24, 0n, 26315), 26315);
  assert.deepEqual(logitech.map((one) => one.family), ['Logitech 24 Bit', 'Logitech 32 Bit']);
  assert.equal(readingKey(logitech), '0');

  const jerrold = codeReadings(storedFrame('JerroldO1 16 Bit', 16, 0n, 26315), 26315);
  assert.deepEqual(jerrold.map((one) => one.family), ['JerroldO1 16 Bit']);
  assert.equal(readingKey(jerrold), '0');

  // Pauses of 5282 to 8310 microseconds, past the 8000 the frame reader closes a frame on. `Short 11 Bit 2` sends a
  // set bit as the shorter pause, so the reading is its number and not the frame reader's complement of it.
  assert.equal(readingKey(codeReadings(storedFrame('Short 11 Bit 2', 11, 0x2a5n, 22727), 22727)), '2a5');
  assert.equal(readingKey(codeReadings(storedFrame('Videocrypt 11 Bit Toggle', 11, 0x2a5n, 30303), 30303)), '2a5');

});

test('a code whose bit is a pause\'s length reads as nothing through a row at another carrier, with a duration off by one, or with no closing flash', () => {

  const code = storedFrame('Logitech 24 Bit', 24, 0n, 26315);

  // No row of this rhythm sits at 36 kHz.
  assert.deepEqual(codeReadings(code, 27777), []);

  // One pause a microsecond long is not the row's.
  const off = code.map((one, at) => (at === 10 ? { mark: false, us: one.us + 1 } : one));
  assert.deepEqual(codeReadings(off, 26315), []);

  // A block that ends on the last pause, with no flash to close the frame, holds no whole frame of the row.
  assert.deepEqual(codeReadings(code.slice(0, -2), 26315), []);

});

/** How every record of a device reads through `recordNumber`, each once, and how many records read none. */
function rowNumbers(c: Container, name: string) {

  const group = devices(c).find((one) => one.name === name)!.group!;
  const addresses = irGroups(c)![group]!.addresses;
  const numbers = new Set(addresses.map((address) => recordNumber(c, address)));

  return {
    records: addresses.length,
    numbers: new Set([...numbers].filter((one) => one !== undefined).map((one) => one.toString(16))),
    unread: numbers.has(undefined),
  };

}

test('compiled_protocols_2 and one_steps_config: a Thomson television of Short 11 Bit 2 at 44 kHz and one of Videocrypt 11 Bit Toggle at 33 kHz read every code as the numbers of their code sets, and none as the complement', needing(skipUnless('compiled_protocols_2', 'one_steps_config'), skipWithoutIrArchiveSample()), () => {

  const cases = [
    ['compiled_protocols_2', 'Thomson_TV_(3)', 'codesets/56/5683a36c1fce7284.json', 42, 26],
    [
      'one_steps_config',
      'Thomson_TV_(2)',
      catalogueDevice(IR_ARCHIVE_SAMPLE!, 'Thomson', '28DG57H').codeset!,
      32,
      19,
    ],
  ] as const;

  for (const [name, device, codeset, records, numbers] of cases) {

    const read = rowNumbers(parse(payloadOf(require_(name))), device);
    const stated = new Set(catalogueCommands(IR_ARCHIVE_SAMPLE!, codeset).flatMap((one) => keycodeNumbers(one.keycode)));
    const complements = [...read.numbers].map((one) => (~BigInt(`0x${one}`) & 0x7ffn).toString(16));

    assert.deepEqual([read.records, read.numbers.size, read.unread], [records, numbers, false], name);
    assert.deepEqual([...read.numbers].sort(), [...stated].sort(), name);
    assert.deepEqual(complements.filter((one) => stated.has(one)), [], name);

  }

});

test('h700_config: three codes still read no way, a Roku\'s Netflix sent at 39.3 kHz as eight cells and a pause before the frame its family states, and a television\'s two codes of repeat frames alone', skipUnless('h700_config'), () => {

  const c = parse(payloadOf(require_('h700_config')));
  const unread = (name: string): number[] => {
    const group = devices(c).find((one) => one.name === name)!.group!;
    return irGroups(c)![group]!.addresses.filter((address) => recordKey(c, address) === undefined);
  };

  const [netflix] = unread('Roku');
  const repeats = unread('TV');

  assert.equal(irCarrier(c, netflix!)?.periodNs, 25429);
  assert.equal(repeats.length, 2);

  for (const address of repeats) {
    const words = irSentWords(c, address, irHeaderPointers(c, address)[0]!)!;
    const marks = pulsesOfWords(words).filter((one) => one.mark).map((one) => one.us);
    assert.deepEqual(marks, [9011, 570, 9011, 570, 9010, 569]);
  }

});

test('a code whose bit is a pause\'s length sent as fields of other widths reads as its fields, keyed as its keycode is: two frames of 16 and 20 bits, and one value in sections of 17 and 21', () => {

  // `Samsung 16 and 20 Bit`: a frame of 16 bits, a separator, a frame of 20; its block as the row sends it.
  const twoFrames = [
    { mark: false, us: 32767 },
    ...blockOfStatedCode(statedCode('G:Samsung 16 and 20 Bit:()(0x0400_1xE24DB)():3', { widths: [16, 20] })!, 26315, 'once')!,
  ];
  // `Samsung 38 Bit`: one value of 38 bits in sections of 17 and 21, each section's last set bit carried by its pause.
  const sections = [
    { mark: false, us: 32767 },
    ...pulsesOfStatedCode('Samsung 38 Bit', 38, (0x00801n << 21n) | 0x1c8ab5n, 26315)!,
  ];

  // The frame reader reads each as one frame through the separator, its pause the one set bit: 37 bits, `100000`.
  for (const train of [twoFrames, sections]) {
    assert.deepEqual(framesOfPulses(train).map((one) => [one.bits, one.value.toString(16)]), [[37, '100000']]);
  }

  assert.equal(readingKey(codeReadings(twoFrames, 26315)), '400_e24db');
  assert.deepEqual(keycodeKeys('G:Samsung 16 and 20 Bit:()(0x0400_1xE24DB)():3'), ['400_e24db']);
  assert.equal(readingKey(codeReadings(sections, 26315)), '801_1c8ab5');
  assert.deepEqual(keycodeKeys('G:Samsung 38 Bit:()(0x00801_1x1C8AB5)():3'), ['801_1c8ab5']);

  // And each keycode is of the kind its code reads as, so a takeover matching codes by kind finds it.
  assert.deepEqual([...readingKinds(codeReadings(twoFrames, 26315))], ['Samsung 16 and 20 Bit']);
  assert.deepEqual([...keycodeReadingKinds('G:Samsung 16 and 20 Bit:()(0x0400_1xE24DB)():3')!], ['Samsung 16 and 20 Bit']);
  assert.deepEqual([...readingKinds(codeReadings(sections, 26315))], ['Samsung 38 Bit']);
  assert.deepEqual([...keycodeReadingKinds('G:Samsung 38 Bit:()(0x00801_1x1C8AB5)():3')!], ['Samsung 38 Bit']);

  // The control: at another carrier no row reads them, and the frame reader's reading stands.
  assert.equal(readingKey(codeReadings(sections, 27777)), '100000');

});

test('compiled_protocols_2: two Samsung DVD players, of Samsung 16 and 20 Bit and of Samsung 38 Bit, read every code as its two fields, 39 and 33 keys, exactly those of the BD-D5100\'s and the BDC8000\'s code sets, where every code read as one number', needing(skipUnless('compiled_protocols_2'), skipWithoutIrArchiveSample()), () => {

  const c = parse(payloadOf(require_('compiled_protocols_2')));
  const cases = [
    ['Samsung_DVD', 'BD-D5100', 46, 39],
    ['Samsung_DVD_(2)', 'BDC8000', 35, 33],
  ] as const;

  for (const [name, model, records, keys] of cases) {

    const group = devices(c).find((one) => one.name === name)!.group!;
    const read = irGroups(c)![group]!.addresses.map((address) => recordKey(c, address));
    const codeset = catalogueDevice(IR_ARCHIVE_SAMPLE!, 'Samsung', model).codeset!;
    const held = new Set(catalogueCommands(IR_ARCHIVE_SAMPLE!, codeset).flatMap((one) => keycodeKeys(one.keycode)));

    assert.deepEqual([read.length, new Set(read).size], [records, keys], name);
    assert.deepEqual([...new Set(read)].sort(), [...held].sort(), name);

  }

});

/**
 * How the records of each named device read: by the frame reader as one frame or two, by one row, in fields, both ways,
 * or not at all.
 */
function census(c: Container, names: readonly string[]) {

  const out: Record<string, Record<string, number>> = {};

  for (const one of devices(c)) {

    // A device the configuration gives no name is named by its group.
    const name = one.name ?? `group ${one.group}`;

    if (!names.includes(name) || one.group === undefined) continue;

    const counts = {
      frame: 0,
      frames: 0,
      row: 0,
      fields: 0,
      both: 0,
      none: 0,
    };

    for (const address of irGroups(c)![one.group]!.addresses) {

      const words = irSentWords(c, address, irHeaderPointers(c, address)[0]!);
      const readings = codeReadings(pulsesOfWords(words ?? []), irCarrier(c, address)?.periodNs);
      const key = readingKey(readings);

      if (key === undefined) counts.none += 1;
      else if (key.includes('|')) counts.both += 1;
      else if (readings[0]!.family === undefined && readings[0]!.values.length === 2) counts.frames += 1;
      else if (readings[0]!.values.length > 1) counts.fields += 1;
      else if (readings[0]!.family === undefined) counts.frame += 1;
      else counts.row += 1;

      // The takeover's key is this one.
      assert.equal(recordKey(c, address), key);

    }

    out[name] = counts;

  }

  return out;

}

const CENSUS = [
  ['h525_config', {
    Amplifier_Genius: { frame: 8, frames: 0, row: 0, fields: 0, both: 0, none: 0 },
    TV_Panasonic: { frame: 67, frames: 0, row: 0, fields: 0, both: 0, none: 0 },
    XBOX_360: { frame: 0, frames: 0, row: 61, fields: 0, both: 0, none: 0 },
    'X96 Box': { frame: 64, frames: 0, row: 0, fields: 0, both: 0, none: 0 },
  }],
  ['h525_config_2', {
    Tv: { frame: 6, frames: 0, row: 0, fields: 0, both: 101, none: 0 },
  }],
  ['h525_friend_asfound_config', {
    Tv: { frame: 1, frames: 0, row: 11, fields: 50, both: 0, none: 0 },
    'Settop-box': { frame: 42, frames: 0, row: 0, fields: 0, both: 0, none: 0 },
  }],
  ['h515_onyiaic_asfound_config', {
    'AV-ontvanger': { frame: 78, frames: 0, row: 0, fields: 0, both: 0, none: 0 },
    Tv: { frame: 83, frames: 0, row: 0, fields: 0, both: 0, none: 0 },
    Dvd: { frame: 68, frames: 0, row: 0, fields: 0, both: 0, none: 0 },
    'group 4': { frame: 0, frames: 0, row: 65, fields: 0, both: 0, none: 0 },
  }],
  ['h555_asfound_config', {
    'Dvd-recorder': { frame: 9, frames: 71, row: 0, fields: 0, both: 0, none: 0 },
    Tv: { frame: 65, frames: 0, row: 0, fields: 0, both: 0, none: 0 },
    'AV-ontvanger': { frame: 32, frames: 23, row: 0, fields: 0, both: 0, none: 0 },
  }],
  ['arch8_config_a', {
    Media_Center_PC: { frame: 0, frames: 0, row: 163, fields: 0, both: 0, none: 0 },
  }],
  ['compiled_protocols', {
    Samsung_TV: { frame: 6, frames: 0, row: 0, fields: 0, both: 100, none: 0 },
  }],
  ['compiled_protocols_2', {
    Yamaha_DVD: { frame: 0, frames: 0, row: 0, fields: 46, both: 0, none: 0 },
    'Thomson_TV_(3)': { frame: 0, frames: 0, row: 42, fields: 0, both: 0, none: 0 },
    Samsung_DVD: { frame: 0, frames: 0, row: 0, fields: 46, both: 0, none: 0 },
    'Samsung_DVD_(2)': { frame: 0, frames: 0, row: 0, fields: 35, both: 0, none: 0 },
  }],
  ['one_steps_config', {
    'Thomson_TV_(2)': { frame: 0, frames: 0, row: 32, fields: 0, both: 0, none: 0 },
  }],
  ['h650_test_config', {
    LG_TV: { frame: 84, frames: 0, row: 1, fields: 0, both: 0, none: 0 },
  }],
  ['one_spare_20260830', {
    Motorola_STB: { frame: 47, frames: 0, row: 2, fields: 0, both: 0, none: 0 },
  }],
  ['h350_config', {
    TV: { frame: 0, frames: 0, row: 0, fields: 52, both: 0, none: 0 },
    Radio: { frame: 0, frames: 0, row: 0, fields: 30, both: 0, none: 0 },
  }],
  ['h885_a_config', {
    'AV-ontvanger-Woonkamer': { frame: 1, frames: 0, row: 18, fields: 73, both: 0, none: 0 },
    PVR: { frame: 0, frames: 0, row: 0, fields: 42, both: 0, none: 0 },
  }],
  ['h885_b_config', {
    Tv: { frame: 74, frames: 0, row: 0, fields: 1, both: 0, none: 0 },
  }],
] as const;

for (const [name, expected] of CENSUS) {
  test(`${name}: every record of the devices named reads, by the frame reader as one frame or two, by a row of the rhythm table, in fields or both ways, exactly as counted`, skipUnless(name), () => {

    const c = parse(payloadOf(require_(name)));

    assert.deepEqual(census(c, Object.keys(expected)), expected);

  });
}

test('h525_config: a class 5 body read as a duration block is three words and no code, and spelled out through its symbol table is 323 words that read as one number', skipUnless('h525_config'), () => {

  const c = parse(payloadOf(require_('h525_config')));
  const first = irGroups(c)![1]!.addresses[0]!;
  const pointer = irHeaderPointers(c, first)[0]!;

  // The control: the class 1 reader handed the body walks to a zero word three words in and reads no code.
  assert.equal(irBlockWords(c, pointer)!.length, 3);
  assert.equal(irFrame(c, first), undefined);

  assert.equal(irSentWords(c, first, pointer)!.length, 323);
  assert.equal(recordKey(c, first), '400401004041');
  assert.equal(recordNumber(c, first), 0x400401004041n);

});
