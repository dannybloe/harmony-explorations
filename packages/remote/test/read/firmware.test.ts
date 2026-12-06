/**
 * **A remote's firmware read as a file of its own**, `readFirmware`, tried on pretend remotes that serve the flash
 * read off bench units: the two pages of the processor's own flash of a Harmony 600, 650 and 665, of a Harmony 700 as it
 * arrived stuck in safe mode, after its reinstall and after its install of 2.8, and the Harmony One's application at
 * external `0x020000`, the 3.4 code image, which section 88 found byte for byte the copy a remote runs. No remote is
 * opened here.
 *
 * **What is claimed.**
 *
 * * **Each image comes back whole at the length its header states, and verifies**: 70336 bytes at 0.2 on the 600 and
 *   the 650, 75968 at 0.5 on the 665, 76672 at 2.8 on the 700, 71552 at 2.5 on the repaired 700, and 60050 at 3.4 on
 *   the One, each byte for byte the bytes at its place.
 * * **No read reaches past the place**: on the 600, 650, 665 and 700 nothing from program address `0x1EC00` up, the
 *   settings store, so neither it nor the identity block above it is read; on the One nothing at or above `0x040000`,
 *   the configuration. Every read is even, none starts past the page offset `0xFFC0` or runs past its page, the three
 *   rules `readInternalMemory` holds the caller to, checked here by a pretend remote that refuses as the real one does.
 * * **The 700 as it arrived is refused whole**, `FirmwareCheckError`: its copy at `0x9000` fails the checksum, which is
 *   the remote's own test of an application, and verified only after the reinstall.
 * * **Refused before the image is read**: a remote reporting architecture 9, a Harmony 525, after its version alone;
 *   a header stating a length past the place, which would take the settings store, after the header alone; and a place
 *   with no header.
 *
 * **The control**: one byte flipped inside the 665's image gives `FirmwareCheckError`, so the check can fail; and a read
 * of 62 bytes at a time, which lands a read in the last 64 bytes of page `0xFE`, still never starts past `0xFFC0`.
 *
 * **Which models**: the Harmony One and the Harmony 600, 650, 665 and 700, `FIRMWARE_PLACES`; the reference's two
 * firmware pages, "Saving the firmware as a file".
 *
 * **The table an application reads before it offers to save firmware**: `FIRMWARE_PLACES` names an architecture
 * exactly when `readFirmware` reads one, and its first read lands at the place's start in the place's memory, so an
 * application that offers the action by the table never offers one the read then refuses.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { load, skipUnless } from '@freeharmony-sdk/lab';
import { encodeVersionBlock } from '@freeharmony-sdk/usb/protocol';

import {
  FIRMWARE_PLACES,
  FirmwareCheckError,
  FirmwareReadRefusal,
  readFirmware,
  type FirmwareReader,
} from '../../src/index.ts';

/** One read a pretend remote was asked for, in the place's own address space. */
interface Asked {
  readonly memory: 'external' | 'internal';
  readonly address: number;
  readonly count: number;
}

const PAGE = 0x10000;

/**
 * A pretend Harmony 600, 650, 665 or 700: its version block, and the processor's own two pages, refusing a read as the
 * real `readInternalMemory` does. Every read is recorded by program address.
 */
function internalRemote(
  firmware: number,
  fe: Uint8Array,
  ff: Uint8Array,
): { reader: FirmwareReader; asked: Asked[] } {

  const asked: Asked[] = [];
  const reader: FirmwareReader = {
    getVersion: async () => encodeVersionBlock({ architecture: 14, firmware }),
    readFlash: async () => {
      throw new Error('a Harmony 600, 650, 665 or 700 firmware read asked for external flash');
    },
    readInternalMemory: async (subSelector, offset, count) => {

      if (count % 2 !== 0) throw new Error(`an odd read of ${count}`);

      if (offset > 0xffc0) throw new Error(`a read at offset 0x${offset.toString(16)}`);

      if (offset + count > PAGE) throw new Error(`a read running past its page from 0x${offset.toString(16)}`);

      const page = subSelector === 0xfe ? fe : ff;
      asked.push({
        memory: 'internal',
        address: (subSelector - 0xfe) * PAGE + offset,
        count,
      });

      return page.slice(offset, offset + count);

    },
  };

  return { reader, asked };

}

/** A pretend Harmony One: its version block, and external flash holding `code` at `0x020000` and other bytes after. */
function oneRemote(code: Uint8Array): { reader: FirmwareReader; asked: Asked[] } {

  const flash = new Uint8Array(0x050000).fill(0x5a);
  flash.set(code, 0x020000);

  const asked: Asked[] = [];
  const reader: FirmwareReader = {
    getVersion: async () => encodeVersionBlock({ architecture: 12, firmware: 0x34 }),
    readFlash: async (address, count) => {
      asked.push({
        memory: 'external',
        address,
        count,
      });
      return flash.slice(address, address + count);
    },
    readInternalMemory: async () => {
      throw new Error('a Harmony One firmware read asked for the processor\'s own flash');
    },
  };

  return { reader, asked };

}

/** The two pages of a unit's processor flash, by their lab names. */
function pages(fe: string, ff: string): [Uint8Array, Uint8Array] | undefined {

  const a = load(fe);
  const b = load(ff);

  return a === undefined || b === undefined ? undefined : [a, b];

}

/** The program memory the two pages hold, page `0xFE` first. */
function program(two: [Uint8Array, Uint8Array]): Uint8Array {

  const out = new Uint8Array(2 * PAGE);
  out.set(two[0], 0);
  out.set(two[1], PAGE);

  return out;

}

const UNITS = [
  { name: 'Harmony 600', fe: 'h600_internal_fe_region', ff: 'h600_internal_ff_region', firmware: 0x02, version: '0.2', size: 70336 },
  { name: 'Harmony 650', fe: 'h650_internal_fe', ff: 'h650_page_ff', firmware: 0x02, version: '0.2', size: 70336 },
  { name: 'Harmony 665', fe: 'h665_internal_fe', ff: 'h665_internal_ff', firmware: 0x05, version: '0.5', size: 75968 },
  { name: 'Harmony 700 on 2.8', fe: 'h700_28_internal_fe', ff: 'h700_28_internal_ff', firmware: 0x28, version: '2.8', size: 76672 },
  { name: 'Harmony 700 repaired', fe: 'h700_repaired_internal_fe', ff: 'h700_repaired_internal_ff', firmware: 0x25, version: '2.5', size: 71552 },
];

test('on the Harmony 600, 650, 665 and 700 the application comes back whole at its header\'s length and verifies, and no read reaches the settings store',
  skipUnless(...UNITS.flatMap((unit) => [unit.fe, unit.ff])), async () => {

    for (const unit of UNITS) {

      const two = pages(unit.fe, unit.ff) as [Uint8Array, Uint8Array];
      const remote = internalRemote(unit.firmware, ...two);
      const saved = await readFirmware(remote.reader);

      assert.equal(saved.architecture, 14, unit.name);
      assert.equal(saved.version, unit.version, unit.name);
      assert.equal(saved.reported, unit.version, unit.name);
      assert.equal(saved.bytes.length, unit.size, unit.name);
      assert.deepEqual(saved.bytes, program(two).slice(0x9000, 0x9000 + unit.size), unit.name);

      const highest = Math.max(...remote.asked.map((one) => one.address + one.count));
      assert.ok(highest <= 0x1ec00, `${unit.name}: read up to 0x${highest.toString(16)}`);
      assert.equal(Math.min(...remote.asked.map((one) => one.address)), 0x9000, unit.name);
    }

  });

test('on the Harmony One the application at 0x020000 comes back whole, 60050 bytes at 3.4, and no read reaches the configuration',
  skipUnless('one34_code'), async () => {

    const code = load('one34_code') as Uint8Array;
    const remote = oneRemote(code);
    const saved = await readFirmware(remote.reader);

    assert.equal(saved.architecture, 12);
    assert.equal(saved.version, '3.4');
    assert.equal(saved.bytes.length, 60050);
    assert.deepEqual(saved.bytes, code.slice(0, 60050));

    const highest = Math.max(...remote.asked.map((one) => one.address + one.count));
    assert.ok(highest <= 0x040000, `read up to 0x${highest.toString(16)}`);

  });

test('the Harmony 700 as it arrived, its copy at 0x9000 failing its checksum, is refused whole',
  skipUnless('h700_internal_fe', 'h700_internal_ff'), async () => {

    const two = pages('h700_internal_fe', 'h700_internal_ff') as [Uint8Array, Uint8Array];
    const remote = internalRemote(0x25, ...two);

    await assert.rejects(readFirmware(remote.reader), FirmwareCheckError);

  });

test('the control: a byte flipped inside the image is refused, and reads of 62 bytes never start past offset 0xFFC0',
  skipUnless('h665_internal_fe', 'h665_internal_ff'), async () => {

    const [fe, ff] = pages('h665_internal_fe', 'h665_internal_ff') as [Uint8Array, Uint8Array];
    const flipped = ff.slice();
    flipped[0x100] = (flipped[0x100] as number) ^ 0x01;

    await assert.rejects(readFirmware(internalRemote(0x05, fe, flipped).reader), FirmwareCheckError);

    // The pretend remote refuses a read past 0xFFC0 or past its page, so this passing is the claim.
    const small = internalRemote(0x05, fe, ff);
    const saved = await readFirmware(small.reader, { chunkBytes: 62 });
    assert.equal(saved.bytes.length, 75968);
    assert.ok(small.asked.some((one) => one.address < PAGE && one.address + one.count === PAGE));

  });

test('refused before the image is read: a Harmony 525 after its version, a header past the place after the header, a place with no header', async () => {

  let asked = 0;
  const harmony525: FirmwareReader = {
    getVersion: async () => encodeVersionBlock({ architecture: 9, firmware: 0x30 }),
    readFlash: async () => {
      asked += 1;
      return new Uint8Array(0);
    },
    readInternalMemory: async () => {
      asked += 1;
      return new Uint8Array(0);
    },
  };

  await assert.rejects(readFirmware(harmony525), FirmwareReadRefusal);
  assert.equal(asked, 0);

  // A header whose length runs to 0x1F000, past the settings store at 0x1EC00.
  const fe = new Uint8Array(PAGE);
  fe.set([0, 0, 0xff, 0xff], 0x9000);
  const stated = 0x1f000 - 0x9000 - 8;
  fe.set([stated & 0xff, (stated >> 8) & 0xff, stated >> 16, 0x05, 0x48, 0x47], 0x9004);
  const past = internalRemote(0x05, fe, new Uint8Array(PAGE));

  await assert.rejects(readFirmware(past.reader), FirmwareReadRefusal);
  assert.deepEqual(past.asked, [{ memory: 'internal', address: 0x9000, count: 16 }]);

  const blank = internalRemote(0x05, new Uint8Array(PAGE).fill(0xff), new Uint8Array(PAGE).fill(0xff));

  await assert.rejects(readFirmware(blank.reader), FirmwareReadRefusal);
  assert.equal(blank.asked.length, 1);

});

test('FIRMWARE_PLACES names exactly the architectures readFirmware reads, and each read starts at its place', async () => {

  // The two the reference's firmware pages describe: 12 the Harmony One, 14 the Harmony 600, 650, 665 and 700.
  assert.deepEqual(Object.keys(FIRMWARE_PLACES), ['12', '14']);

  // Every architecture a Harmony reports, from the oldest family to the Harmony Touch, on a pretend remote whose
  // memory is erased, so a place it reads holds no header and the read stops after its first ask.
  for (const architecture of [8, 9, 10, 12, 14, 16, 17, 18]) {

    const asked: Asked[] = [];
    const reader: FirmwareReader = {
      getVersion: async () => encodeVersionBlock({ architecture, firmware: 0x10 }),
      readFlash: async (address, count) => {
        asked.push({
          memory: 'external',
          address,
          count,
        });
        return new Uint8Array(count).fill(0xff);
      },
      readInternalMemory: async (subSelector, offset, count) => {
        asked.push({
          memory: 'internal',
          address: (subSelector - 0xfe) * PAGE + offset,
          count,
        });
        return new Uint8Array(count).fill(0xff);
      },
    };

    await assert.rejects(readFirmware(reader), FirmwareReadRefusal);

    const place = FIRMWARE_PLACES[architecture];

    if (place === undefined) {
      assert.deepEqual(asked, [], `architecture ${architecture} is refused after its version, with nothing read`);
      continue;
    }

    assert.equal(asked.length, 1, `architecture ${architecture} reads its header and stops on an erased place`);
    assert.equal(asked[0]!.memory, place.memory);
    assert.equal(asked[0]!.address, place.start);

  }

});
