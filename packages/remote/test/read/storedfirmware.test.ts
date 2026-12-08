/**
 * **The copy of firmware a remote keeps for its repair mode**, `readStoredFirmware`, tried on pretend remotes that serve
 * the external flash read off bench units: a Harmony 600 as it came, a Harmony 665 as it came, and a Harmony 700 as it
 * arrived, after a stage run stopped past its erase, and after its install of 2.8; and a Harmony One holding the 3.4
 * application of Logitech's package at `0x3D0000`, where its stored copy is, since no unit's read of that place is in
 * the lab. No remote is opened here.
 *
 * **What is claimed.**
 *
 * * **Each stored copy comes back whole at the length its header states, and verifies**: 70336 bytes at 0.2 on the
 *   600, the build it runs; 71552 at 2.5 on the 700 as it arrived; 76672 at 2.8 on the 700 after the install, so a
 *   remote keeps what it installed. Each byte for byte the bytes at the start of external flash.
 * * **Where no copy is kept the answer is undefined**, after one read of the header: the 665 as it came, and the 700
 *   with its staging region left blank. So an application tells "nothing to put back" from a damaged copy.
 * * **No read reaches past the staging region**, `0x020000`, where the safe mode configuration starts, and none goes
 *   to the processor's own flash.
 * * **On a Harmony One the copy at `0x3D0000` comes back**, 60050 bytes at 3.4, and no read leaves `0x3D0000` to
 *   `0x3F0000`.
 * * **Refused**: a Harmony 525, whose stored copy is not read, after its version alone; and a copy that does not
 *   verify, `FirmwareCheckError`, the control that the check can fail.
 *
 * **Which models**: the Harmony One and the Harmony 600, 650, 665 and 700, `STORED_FIRMWARE_PLACES`; the reference's
 * pages of their firmware, "Installing an application" and "Installing firmware".
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { load, skipUnless } from '@freeharmony-sdk/lab';
import { encodeVersionBlock } from '@freeharmony-sdk/usb/protocol';

import {
  FirmwareCheckError,
  FirmwareReadRefusal,
  STORED_FIRMWARE_PLACES,
  readStoredFirmware,
  type FirmwareReader,
} from '../../src/index.ts';

/** Where the safe mode configuration starts, the end of the staging region. */
const STAGING_END = 0x020000;

/** A pretend remote of this platform serving `flash` from external `0x000000`, recording every read. */
function stagingRemote(
  architecture: number,
  firmware: number,
  flash: Uint8Array,
): { reader: FirmwareReader; asked: { address: number; count: number }[] } {

  const asked: { address: number; count: number }[] = [];
  const reader: FirmwareReader = {
    getVersion: async () => encodeVersionBlock({ architecture, firmware }),
    readFlash: async (address, count) => {
      asked.push({ address, count });
      return flash.slice(address, address + count);
    },
    readInternalMemory: async () => {
      throw new Error('a stored copy read asked for the processor\'s own flash');
    },
  };

  return { reader, asked };

}

const KEPT = [
  { name: 'Harmony 600 as it came', read: 'h600_external_region', firmware: 0x02, version: '0.2', size: 70336 },
  { name: 'Harmony 700 as it arrived', read: 'h700_staging_region', firmware: 0x25, version: '2.5', size: 71552 },
  { name: 'Harmony 700 after the install of 2.8', read: 'h700_28_staging_region', firmware: 0x28, version: '2.8', size: 76672 },
];

test('a stored copy comes back whole at its header\'s length and verifies, and no read reaches past the staging region',
  skipUnless(...KEPT.map((unit) => unit.read)), async () => {

    for (const unit of KEPT) {

      const flash = load(unit.read)!;
      const remote = stagingRemote(14, unit.firmware, flash);
      const stored = await readStoredFirmware(remote.reader);

      assert.ok(stored !== undefined, unit.name);
      assert.equal(stored.version, unit.version, unit.name);
      assert.equal(stored.bytes.length, unit.size, unit.name);
      assert.deepEqual(stored.bytes, flash.slice(0, unit.size), unit.name);
      assert.ok(remote.asked.every((one) => one.address + one.count <= STAGING_END), unit.name);

    }

  });

test('where no copy is kept the answer is undefined after the header alone: a Harmony 665 as it came, a Harmony 700 left blank',
  skipUnless('h665_flash', 'h700_after_failed_stage_region'), async () => {

    for (const [read, firmware] of [['h665_flash', 0x05], ['h700_after_failed_stage_region', 0x25]] as const) {

      const remote = stagingRemote(14, firmware, load(read)!);

      assert.equal(await readStoredFirmware(remote.reader), undefined, read);
      assert.equal(remote.asked.length, 1, read);

    }

  });

test('on a Harmony One the copy at 0x3D0000 comes back whole, 60050 bytes at 3.4, and no read leaves its place',
  skipUnless('one34_code'), async () => {

    const code = load('one34_code')!;
    const flash = new Uint8Array(0x400000).fill(0xff);
    flash.set(code, 0x3d0000);

    const one = stagingRemote(12, 0x34, flash);
    const stored = await readStoredFirmware(one.reader);

    assert.equal(stored?.version, '3.4');
    assert.equal(stored?.bytes.length, 60050);
    assert.deepEqual(stored?.bytes, code);
    assert.ok(one.asked.every((read) => read.address >= 0x3d0000 && read.address + read.count <= 0x3f0000));

  });

test('refused: a Harmony 525 after its version alone, and the control, a byte flipped inside a stored copy',
  skipUnless('h600_external_region'), async () => {

    const harmony525 = stagingRemote(9, 0x30, new Uint8Array(STAGING_END));

    await assert.rejects(readStoredFirmware(harmony525.reader), FirmwareReadRefusal);
    assert.equal(harmony525.asked.length, 0);

    const flipped = load('h600_external_region')!.slice();
    flipped[0x100] = (flipped[0x100] as number) ^ 0x01;

    await assert.rejects(readStoredFirmware(stagingRemote(14, 0x02, flipped).reader), FirmwareCheckError);

  });

test('STORED_FIRMWARE_PLACES names the Harmony One\'s place and the Harmony 600, 650, 665 and 700\'s staging region', () => {
  assert.deepEqual(STORED_FIRMWARE_PLACES, {
    12: { memory: 'external', start: 0x3d0000, end: 0x3f0000 },
    14: { memory: 'external', start: 0, end: STAGING_END },
  });
});
