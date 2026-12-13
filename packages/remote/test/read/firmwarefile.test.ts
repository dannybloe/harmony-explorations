/**
 * The firmware file, `src/firmwarefile.ts`: an image and its description in one ZIP, named by its fingerprint, and
 * read back trusting the image alone.
 *
 * **What the other end of each check is.** The fingerprint is checked by Python's `hashlib` over the member
 * Python's `zipfile` reads out of the archive, so neither the archive nor the digest is ours on that side; the
 * expected name is written out by hand from the Harmony 600's 0.2 image, whose SHA-256 the lab's own notes state.
 * A file repacked with deflate by Python, as a person repacking it with an ordinary tool would, reads the same.
 *
 * **What the refusals are held to.** An image one byte off, or with a byte past the length its header states, is
 * refused when packed and when read; a description whose version, size, fingerprint or checksum disagrees with the
 * image is reported and the image still handed back, since the image is what is trusted; a file renamed to look
 * like other firmware is reported by its name.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  firmwareFilePath,
  load,
  skipUnless,
  skipUnlessFirmwareFile,
} from '@freeharmony-sdk/lab';
import { readZip, writeZip } from '@freeharmony-sdk/config/internal';

import {
  FirmwareFileError,
  SUPPORTED_FIRMWARE,
  isSupportedFirmware,
  packFirmware,
  supportedFirmwareOf,
  unpackFirmware,
  type FirmwareOrigin,
} from '../../src/firmwarefile.ts';

/** Run Python with a script and return what it prints. */
function python(script: string, ...args: string[]): string {
  return execFileSync('python3', ['-I', '-c', script, ...args], { encoding: 'utf8' });
}

const origin: FirmwareOrigin = {
  model: 'Harmony 600',
  skin: 71,
  architecture: 14,
  reportedVersion: '0.2',
  source: 'remote',
  date: new Date('2026-12-05T13:07:51Z'),
};

/** The Harmony 600's 0.2 application, as the lab holds it. */
function image(): Uint8Array {
  return load('h600_code_complete') as Uint8Array;
}

describe('a firmware file', skipUnless('h600_code_complete'), () => {

  it('is named by the model, the version and the first eight digits of the fingerprint', () => {

    const file = packFirmware(image(), origin);

    assert.equal(file.name, 'harmony-600-0.2-8cf8422a');
    assert.deepEqual(file.description, {
      format: 1,
      model: 'Harmony 600',
      skin: 71,
      architecture: 14,
      version: '0.2',
      reportedVersion: '0.2',
      size: 70336,
      sha256: file.description.sha256,
      checksum: file.description.checksum,
      source: 'remote',
      date: '2026-12-05',
    });

  });

  it('holds the image and its description, and Python finds the image by its stated fingerprint', () => {

    const file = packFirmware(image(), origin);
    const folder = mkdtempSync(join(tmpdir(), 'firmware-'));

    try {
      const path = join(folder, `${file.name}.zip`);
      writeFileSync(path, file.bytes);

      const listed = python(
        'import sys, zipfile, hashlib, json\n'
        + 'z = zipfile.ZipFile(sys.argv[1])\n'
        + 'print(" ".join(z.namelist()))\n'
        + 'print(hashlib.sha256(z.read(z.namelist()[0])).hexdigest())\n'
        + 'print(json.loads(z.read(z.namelist()[1]))["sha256"])\n',
        path,
      );

      const [names, digest, stated] = listed.trim().split('\n');
      assert.equal(names, 'harmony-600-0.2-8cf8422a.bin harmony-600-0.2-8cf8422a.json');
      assert.equal(digest, stated);
      assert.ok(digest!.startsWith('8cf8422a'));
    } finally {
      rmSync(folder, { recursive: true });
    }

  });

  it('reads back as the image it was packed from, with nothing disagreeing', () => {

    const file = packFirmware(image(), origin);
    const unpacked = unpackFirmware(file.bytes);

    assert.equal(unpacked.name, file.name);
    assert.deepEqual(unpacked.image, image());
    assert.deepEqual(unpacked.stated, file.description);
    assert.deepEqual(unpacked.differences, []);

  });

  it('is the same bytes every time it is packed from the same image and origin', () => {
    assert.deepEqual(packFirmware(image(), origin).bytes, packFirmware(image(), origin).bytes);
  });

  it('repacked by Python with deflate reads the same', () => {

    const file = packFirmware(image(), origin);
    const folder = mkdtempSync(join(tmpdir(), 'firmware-'));

    try {
      const packed = join(folder, 'ours.zip');
      const repacked = join(folder, 'theirs.zip');
      writeFileSync(packed, file.bytes);

      python(
        'import sys, zipfile\n'
        + 'src = zipfile.ZipFile(sys.argv[1])\n'
        + 'with zipfile.ZipFile(sys.argv[2], "w", zipfile.ZIP_DEFLATED) as z:\n'
        + '  for n in src.namelist(): z.writestr(n, src.read(n))\n',
        packed,
        repacked,
      );

      const unpacked = unpackFirmware(new Uint8Array(readFileSync(repacked)));
      assert.deepEqual(unpacked.image, image());
      assert.deepEqual(unpacked.differences, []);
    } finally {
      rmSync(folder, { recursive: true });
    }

  });

  it('is not packed from an image one byte off, or with a byte past its stated length', () => {

    const changed = image().slice();
    changed[changed.length - 100]! ^= 0x01;

    const longer = new Uint8Array(image().length + 1);
    longer.set(image());

    assert.throws(() => packFirmware(changed, origin), (err: unknown) => err instanceof FirmwareFileError && /does not verify/.test(err.message));
    assert.throws(() => packFirmware(longer, origin), (err: unknown) => err instanceof FirmwareFileError && /header states/.test(err.message));

  });

  it('is not read when its image is one byte off', () => {

    const file = packFirmware(image(), origin);
    const members = readZip(file.bytes);
    const changed = members[0]!.bytes.slice();
    changed[100]! ^= 0x01;

    const tampered = writeZip([{ name: members[0]!.name, bytes: changed }, members[1]!]);
    assert.throws(() => unpackFirmware(tampered), FirmwareFileError);

  });

  it('reports a description that disagrees with its image, and still hands the image back', () => {

    const file = packFirmware(image(), origin);
    const members = readZip(file.bytes);
    const description = { ...file.description, version: '0.3', size: 1 };
    const edited = writeZip([members[0]!, { name: members[1]!.name, bytes: new TextEncoder().encode(JSON.stringify(description)) }]);

    const unpacked = unpackFirmware(edited);
    assert.deepEqual(unpacked.image, image());
    assert.deepEqual(unpacked.differences, [
      'the description states version 0.3 and the image 0.2',
      'the description states size 1 and the image 70336',
    ]);

  });

  it('reports a name that is not the image\'s fingerprint', () => {

    const file = packFirmware(image(), origin);
    const members = readZip(file.bytes);
    const renamed = writeZip([{ name: 'harmony-600-0.3-00000000.bin', bytes: members[0]!.bytes }, members[1]!]);

    const unpacked = unpackFirmware(renamed);
    assert.equal(unpacked.differences.length, 1);
    assert.match(unpacked.differences[0]!, /does not end in the image's version and fingerprint, 0\.2-8cf8422a/);

  });

  it('zipped again on a Mac, folder and hidden copies and all, reads the same', () => {

    const file = packFirmware(image(), origin);
    const members = readZip(file.bytes);

    // What Finder's Compress gives for a folder holding the two: the folder, the files in it, and beside them the
    // __MACOSX folder with a ._ copy of each, plus a .DS_Store.
    const repacked = writeZip([
      { name: 'firmware/', bytes: new Uint8Array(0) },
      { name: `firmware/${members[0]!.name}`, bytes: members[0]!.bytes },
      { name: `firmware/${members[1]!.name}`, bytes: members[1]!.bytes },
      { name: 'firmware/.DS_Store', bytes: new Uint8Array(16) },
      { name: `__MACOSX/firmware/._${members[0]!.name}`, bytes: new Uint8Array(82) },
      { name: `__MACOSX/firmware/._${members[1]!.name}`, bytes: new Uint8Array(82) },
    ]);

    const unpacked = unpackFirmware(repacked);
    assert.equal(unpacked.name, file.name);
    assert.deepEqual(unpacked.image, image());
    assert.deepEqual(unpacked.differences, []);

  });

  it('is not read with no image or two', () => {

    const file = packFirmware(image(), origin);
    const members = readZip(file.bytes);

    assert.throws(() => unpackFirmware(writeZip([members[1]!])), /holds 0/);
    assert.throws(() => unpackFirmware(writeZip([members[0]!, { name: 'other.bin', bytes: members[0]!.bytes }])), /holds 2/);

  });

});

describe('the firmware the libraries support', () => {

  it('is one version for each model the libraries write, the 700\'s 2.8 and the 650\'s 0.4 among them', () => {
    assert.deepEqual(
      SUPPORTED_FIRMWARE.map((entry) => `${entry.model} ${entry.version}`),
      [
        'Harmony One 3.4',
        'Harmony 300 1.4',
        'Harmony 350 1.4',
        'Harmony 600 0.2',
        'Harmony 650 0.4',
        'Harmony 665 0.5',
        'Harmony 700 2.8',
      ],
    );
  });

  // Each supported firmware's file name, worked out here by hand rather than by `firmwareFileName`, so the test does
  // not take the name from the code it checks. Read from the folder FIRMWARE_PATH names or the cache `make firmware` fills.
  const nameOf = (entry: (typeof SUPPORTED_FIRMWARE)[number]): string =>
    `${entry.model.toLowerCase().replace(/ /g, '-')}-${entry.version}-${entry.sha256.slice(0, 8)}`;

  it('is each the image of the lab\'s firmware file of that name, read through the file',
    skipUnlessFirmwareFile(...SUPPORTED_FIRMWARE.map(nameOf)), () => {

    for (const entry of SUPPORTED_FIRMWARE) {

      const name = nameOf(entry);
      const path = firmwareFilePath(name)!;
      const unpacked = unpackFirmware(new Uint8Array(readFileSync(path)));

      assert.equal(unpacked.facts.sha256, entry.sha256, name);
      assert.equal(unpacked.facts.version, entry.version, name);
      assert.equal(unpacked.stated?.model, entry.model, name);
      assert.ok(isSupportedFirmware(entry.model, unpacked.facts), name);
    }

  });

  it('is judged by the fingerprint and not the version: the 650\'s 0.2 and the 600\'s 0.2 are not each other\'s',
    skipUnlessFirmwareFile('harmony-650-0.2-2f898126'), () => {

    const h650 = unpackFirmware(new Uint8Array(readFileSync(firmwareFilePath('harmony-650-0.2-2f898126')!)));

    assert.equal(h650.facts.version, '0.2');
    assert.equal(isSupportedFirmware('Harmony 600', h650.facts), false);
    assert.equal(isSupportedFirmware('Harmony 650', h650.facts), false);
    assert.equal(supportedFirmwareOf('Harmony 525'), undefined);

  });

});
