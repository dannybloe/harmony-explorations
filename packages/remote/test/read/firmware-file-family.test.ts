/**
 * **A Harmony 300's or 350's firmware read as a file of its own**, `readFileFamilyFirmware`, tried on a pretend remote
 * of that family through the file protocol's guarded transport, opened on their product id as `openFileBasedRemote`
 * opens it. No remote is opened here.
 *
 * **What is claimed.**
 *
 * * **The application comes back whole**: the remote serves the image less its last eight bytes, as the 1.4 firmware
 *   states the size, and the function hands back the image at the length its header states, the eight as `0xFF`,
 *   verifying. Tried on a synthetic image always, and on the bench Harmony 300's and 350's applications as read off the
 *   units where the lab holds them: the 300's comes back as the supported firmware file's image, its SHA-256 the one
 *   `SUPPORTED_FIRMWARE` names for the Harmony 300.
 * * **What it sends is the identity file and the application, each opened for reading, read and closed**, and nothing
 *   else: no open for writing, no other name.
 * * **Refused before the application is opened**: a remote whose identity file states firmware type 4, safe mode, whose
 *   open of the file is not read; and one stating another architecture.
 * * **Refused after it is read**: an image whose checksum does not verify with its last eight bytes as `0xFF`,
 *   `FirmwareCheckError`, and a header whose length is not the served length plus eight.
 * * **The guard opens the name for reading on the Harmony 300 and 350's product id alone**: on a transport whose
 *   product it was not told the open is refused and nothing reaches the remote.
 *
 * **The control**: one byte flipped inside the served image gives `FirmwareCheckError`, so the check can fail.
 *
 * Why an open of the file for reading is a plain read is `FILE_FAMILY_FIRMWARE_PATH`'s docstring in
 * `packages/usb/src/filepipe.ts`, read in the 1.4 application; what the remote serves and why it is eight bytes short
 * is `reference/architectures/harmony-300-350/firmware.md`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import { load, skipUnless } from '@freeharmony-sdk/lab';
import { FakeFileRemote } from '@freeharmony-sdk/testkit/fake-file-remote';
import {
  FILE_FAMILY_FIRMWARE_PATH,
  HARMONY_300_350_PRODUCT_ID,
  firmwareImageChecksum,
  guardFileProtocol,
} from '@freeharmony-sdk/usb/internal';

import {
  FirmwareCheckError,
  FirmwareReadRefusal,
  SUPPORTED_FIRMWARE,
  readFileFamilyFirmware,
} from '../../src/index.ts';

const GUID = new Uint8Array(64).fill(0x11);

/** The identity file of a Harmony 300 on its application, as the bench unit's reads it, guid left out. */
function sysinfo(type = '0x00', arch = '0x10'): string {
  return `arch ${arch}\nskin 0x4F\nusb_vendor_id 0x046D\nusb_product_id 0xC124\nfw_ver 1.4.0\nfw_type ${type}\n`;
}

/**
 * A synthetic image of `length` bytes: the header's checksum word, its length field stating `length - 8`, version 1.4
 * and the `HG` mark, a body of counting bytes and a tail of `0xFF`, the checksum computed over the whole.
 */
function syntheticImage(length: number): Uint8Array {

  const image = new Uint8Array(length);
  for (let i = 10; i < length - 16; i += 1) image[i] = i & 0xff;
  image.fill(0xff, length - 16);

  const field = length - 8;
  image[4] = field & 0xff;
  image[5] = (field >> 8) & 0xff;
  image[6] = (field >> 16) & 0xff;
  image[7] = 0x14;
  image[8] = 0x48;
  image[9] = 0x47;

  const sum = firmwareImageChecksum(image);
  image[0] = sum & 0xff;
  image[1] = (sum >> 8) & 0xff;

  return image;

}

/** A pretend Harmony 300 or 350 serving `served` as its application, behind the guard on the family's product id. */
function remote(
  served: Uint8Array,
  info = sysinfo(),
  told = true,
): { fake: FakeFileRemote; transport: ReturnType<typeof guardFileProtocol> } {

  const fake = new FakeFileRemote({
    sysinfo: info,
    guid: GUID,
    usercfg: new Uint8Array(0),
    normalmode: served,
  });

  // A transport guarded on the family's product id, as `openFileBasedRemote` guards it, or on none.
  return { fake, transport: told ? guardFileProtocol(fake, HARMONY_300_350_PRODUCT_ID) : guardFileProtocol(fake) };

}

/** The names the pretend remote was asked to open, with their mode, in order. */
function opened(fake: FakeFileRemote): string[] {
  return fake.sent
    .filter((report) => report[0] === 0xff && report[1] === 0x01)
    .map((report) => new TextDecoder().decode(report.subarray(5, 64)).replace(/\0+$/, '').split(/[\x80-\xff\0]+/).join(' ').trim());
}

test('a synthetic application comes back whole, the unserved eight as 0xFF, and verifies', async () => {

  const image = syntheticImage(4096);
  const { fake, transport } = remote(image.subarray(0, image.length - 8));
  const progress: [number, number][] = [];

  const saved = await readFileFamilyFirmware(transport, { onProgress: (read: number, total: number) => progress.push([read, total]) });

  assert.equal(saved.architecture, 16);
  assert.equal(saved.reported, '1.4.0');
  assert.equal(saved.skin, 0x4f);
  assert.equal(saved.version, '1.4');
  assert.deepEqual(saved.bytes, image);
  assert.deepEqual(progress.at(-1), [4096, 4096]);

  // The identity file and the application, each opened for reading, and nothing else.
  const names = opened(fake);
  assert.equal(names.length, 2, names.join(', '));
  assert.ok(names[0]!.includes('/sys/sysinfo') && names[0]!.endsWith('R'), names[0]);
  assert.ok(names[1]!.includes(FILE_FAMILY_FIRMWARE_PATH) && names[1]!.endsWith('R'), names[1]);
  assert.equal(fake.erased, false);
  assert.ok(fake.sent.every((report) => report[0] !== 0xff || [0x00, 0x01, 0x04, 0x07].includes(report[1]!)),
    'only ping, open, read and close were sent');

});

test('refused in safe mode and on another architecture before the application is opened', async () => {

  const image = syntheticImage(4096);
  for (const info of [sysinfo('0x04'), sysinfo('0x00', '0x11'), 'arch 0x10\nskin 0x4F\n']) {

    const { fake, transport } = remote(image.subarray(0, image.length - 8), info);
    await assert.rejects(() => readFileFamilyFirmware(transport), FirmwareReadRefusal, info);
    assert.ok(opened(fake).every((name) => !name.includes(FILE_FAMILY_FIRMWARE_PATH)), info);

  }

});

test('refused when the checksum does not verify, the control, and when the length is not the served length plus eight', async () => {

  const image = syntheticImage(4096);
  const flipped = image.slice(0, image.length - 8);
  flipped[2000] = (flipped[2000] ?? 0) ^ 0x01;
  await assert.rejects(() => readFileFamilyFirmware(remote(flipped).transport), FirmwareCheckError);

  // Served whole, eight bytes more than the remote serves: the header's length no longer matches.
  await assert.rejects(() => readFileFamilyFirmware(remote(image).transport), /served/);

});

test('the guard opens the application for reading on the Harmony 300 and 350\'s product id alone', async () => {

  assert.notEqual(process.env['HARMONY_FILE_PATH_EXPERIMENT'], '1');
  const image = syntheticImage(4096);
  const { fake, transport } = remote(image.subarray(0, image.length - 8), sysinfo(), false);

  await assert.rejects(() => readFileFamilyFirmware(transport), /refusing to open \/fw\/normalmode/);
  assert.ok(opened(fake).every((name) => !name.includes(FILE_FAMILY_FIRMWARE_PATH)), 'nothing opened it');

});

test('the bench units\' applications come back whole, the 300\'s as the supported firmware file\'s image',
  skipUnless('h300_code', 'h350_unit_code'), async () => {

  const supported = SUPPORTED_FIRMWARE.find((one: { model: string }) => one.model === 'Harmony 300');
  assert.ok(supported !== undefined);

  for (const name of ['h300_code', 'h350_unit_code'] as const) {

    const served = new Uint8Array(load(name) as Uint8Array);
    const saved = await readFileFamilyFirmware(remote(served).transport);

    assert.equal(saved.bytes.length, served.length + 8, name);
    assert.deepEqual(saved.bytes.subarray(0, served.length), served, name);
    assert.equal(saved.version, '1.4', name);

    if (name === 'h300_code') {
      assert.equal(createHash('sha256').update(saved.bytes).digest('hex'), supported.sha256);
    }
  }

});
