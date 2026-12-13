/**
 * The firmware files and images from a folder given or from archive.org, `src/firmwarearchive.ts`: the fetch step
 * with a pretend fetcher, never the network, the folders the tests read, and the record both are held to.
 *
 * A test cannot hold real firmware, so the fetch is shown on a made up firmware file with a record of its own; the
 * real record is held to `docs/checksums.md` and to whatever copy of each image the lab's table resolves to, which is
 * what makes a copy from the cache or a given folder the same bytes a test reads from anywhere else.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  cachedFilePath,
  cachedFirmwareFilePath,
  cachedImageFile,
  cachedImagePath,
  FIRMWARE_ARCHIVE,
  fetchFirmware,
  sha256Hex,
  storedMember,
  type FirmwareArchive,
} from '../src/firmwarearchive.ts';
import { IMAGES, imagePath, skipUnless } from '../src/index.ts';

import {
  FILE,
  IMAGE,
  NAME,
  RECORD,
  URL_OF_NAME,
  pretend,
  withCache,
  zip,
} from './firmware-fixture.ts';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');

const IMAGE_NAMES = FIRMWARE_ARCHIVE.images.map((entry) => entry.image);

test('the step fetches a file, checks it, keeps it and cuts its images out of it', withCache(async (cache) => {

  const { fetcher, asked } = pretend(() => FILE);

  const outcomes = await fetchFirmware({
    fetcher,
    cache,
    archive: RECORD,
  });

  assert.deepEqual(outcomes, [{ name: NAME, status: 'fetched', images: ['whole', 'cut'] }]);
  assert.deepEqual(asked, [URL_OF_NAME]);
  assert.equal(cachedFirmwareFilePath(NAME, cache, RECORD), cachedFilePath(NAME, cache));
  assert.deepEqual(new Uint8Array(readFileSync(cachedImageFile('whole', cache))), IMAGE);
  assert.deepEqual(new Uint8Array(readFileSync(cachedImageFile('cut', cache))), IMAGE.subarray(0, 64));
  assert.equal(cachedImagePath('cut', cache, RECORD), cachedImageFile('cut', cache));

}));

test('a second run asks archive.org nothing for a file the cache holds', withCache(async (cache) => {

  await fetchFirmware({
    fetcher: pretend(() => FILE).fetcher,
    cache,
    archive: RECORD,
  });

  const again = pretend(() => FILE);

  const outcomes = await fetchFirmware({
    fetcher: again.fetcher,
    cache,
    archive: RECORD,
  });

  assert.equal(outcomes[0]?.status, 'there');
  assert.deepEqual(again.asked, []);

}));

test('a download whose SHA-256 is not the recorded one is refused, asked twice, and nothing is kept', withCache(async (cache) => {

  // The same file with one byte changed: the address is right and the bytes are not.
  const changed = FILE.slice();
  changed[changed.length - 30] = changed.at(-30)! ^ 1;

  const { fetcher, asked } = pretend(() => changed);

  const outcomes = await fetchFirmware({
    fetcher,
    cache,
    archive: RECORD,
  });

  assert.equal(outcomes[0]?.status, 'refused');
  assert.match(outcomes[0]?.reason ?? '', /not the recorded/);
  assert.equal(asked.length, 2);
  assert.equal(existsSync(cachedFilePath(NAME, cache)), false);
  assert.equal(existsSync(cachedImageFile('whole', cache)), false);

}));

test('a download that does not complete is reported as failed, with its reason', withCache(async (cache) => {

  const outcomes = await fetchFirmware({
    fetcher: async () => {
      throw new Error('archive.org answered 503');
    },
    cache,
    archive: RECORD,
  });

  assert.equal(outcomes[0]?.status, 'failed');
  assert.match(outcomes[0]?.reason ?? '', /503/);

}));

test('a cached copy changed after it was written is not used, and the step fetches the file again', withCache(async (cache) => {

  await fetchFirmware({
    fetcher: pretend(() => FILE).fetcher,
    cache,
    archive: RECORD,
  });

  writeFileSync(cachedImageFile('whole', cache), IMAGE.subarray(1));
  writeFileSync(cachedFilePath(NAME, cache), FILE.subarray(1));

  assert.equal(cachedImagePath('whole', cache, RECORD), undefined);
  assert.equal(cachedFirmwareFilePath(NAME, cache, RECORD), undefined);

  const again = pretend(() => FILE);

  const outcomes = await fetchFirmware({
    fetcher: again.fetcher,
    cache,
    archive: RECORD,
  });

  assert.equal(outcomes[0]?.status, 'fetched');
  assert.equal(again.asked.length, 1);
  assert.equal(cachedImagePath('whole', cache, RECORD), cachedImageFile('whole', cache));

}));

test('an image the record states wrongly is refused and not written', withCache(async (cache) => {

  const wrong: FirmwareArchive = {
    files: RECORD.files,
    images: [{ ...RECORD.images[0]!, sha256: sha256Hex(IMAGE.subarray(1)) }],
  };

  const outcomes = await fetchFirmware({
    fetcher: pretend(() => FILE).fetcher,
    cache,
    archive: wrong,
  });

  assert.equal(outcomes[0]?.status, 'refused');
  assert.equal(existsSync(cachedImageFile('whole', cache)), false);

}));

test('a name the record does not hold is refused before anything is asked', async () => {

  const { fetcher, asked } = pretend(() => FILE);

  await assert.rejects(fetchFirmware({
    fetcher,
    names: ['harmony-nothing'],
    archive: RECORD,
  }), /no firmware file named harmony-nothing/);

  assert.deepEqual(asked, []);

});

test('the ZIP reader takes a stored member, answers undefined for an absent one and refuses a compressed one', () => {

  assert.deepEqual(storedMember(FILE, `${NAME}.bin`), IMAGE);
  assert.equal(storedMember(FILE, 'other.bin'), undefined);

  const compressed = zip([{ name: 'a.bin', bytes: IMAGE }], 8);

  assert.throws(() => storedMember(compressed, 'a.bin'), /compressed/);

});

test('the record names images of the lab\'s table, files of its own, and archive.org\'s address of each', () => {

  const files = new Set(FIRMWARE_ARCHIVE.files.map((entry) => entry.name));

  assert.equal(files.size, FIRMWARE_ARCHIVE.files.length, 'a file named twice');

  for (const entry of FIRMWARE_ARCHIVE.files) {
    assert.equal(entry.url, `https://archive.org/download/${entry.name}/${entry.name}.zip`, entry.name);
  }

  for (const entry of FIRMWARE_ARCHIVE.images) {
    assert.ok(IMAGES[entry.image] !== undefined, `${entry.image} is not a name of the lab's table`);
    assert.ok(files.has(entry.file), `${entry.image} comes from ${entry.file}, which the record does not name`);
  }

});

test('every checksum the record holds is stated in docs/checksums.md', () => {

  // The record is what the code checks against and the document is what a person checks against; one stating a
  // checksum the other does not would leave a reader verifying a file against a number the code never uses.
  const document = readFileSync(join(REPO_ROOT, 'docs', 'checksums.md'), 'utf8');
  const missing = [...FIRMWARE_ARCHIVE.files, ...FIRMWARE_ARCHIVE.images]
    .map((entry) => entry.sha256)
    .filter((sha256) => !document.includes(sha256));

  assert.deepEqual(missing, []);

});

test('every image the lab\'s table resolves to is the bytes the record states', skipUnless(...IMAGE_NAMES), () => {

  // What makes a test read the same thing from the cache or a given folder as from anywhere else: each copy found
  // has the recorded checksum. Where the copy comes from the lab's walk, this is the check that the record is right.
  for (const entry of FIRMWARE_ARCHIVE.images) {
    assert.equal(sha256Hex(new Uint8Array(readFileSync(imagePath(entry.image)!))), entry.sha256, entry.image);
  }

});

/**
 * The lab's entry imported afresh with no lab, `cache` as the cache and `given`, where there is one, as the folder a
 * run is given, for the length of `body`.
 */
async function withoutLab(
  cache: string,
  given: string | undefined,
  body: (entry: typeof import('../src/index.ts')) => void,
): Promise<void> {

  const names = ['HARMONY_LAB', 'FIRMWARE_CACHE_PATH', 'FIRMWARE_PATH'];
  const held = names.map((name) => process.env[name]);

  process.env['HARMONY_LAB'] = join(cache, 'no-lab-here');
  process.env['FIRMWARE_CACHE_PATH'] = cache;
  if (given === undefined) delete process.env['FIRMWARE_PATH'];
  else process.env['FIRMWARE_PATH'] = given;

  try {
    const url = new URL('../src/index.ts', import.meta.url).href + `?nolab=${Math.random()}`;
    body(await import(url));
  } finally {
    names.forEach((name, at) => {
      const value = held[at];
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    });
  }

}

test('without the lab a firmware image the cache does not hold skips, naming both ways to supply it', withCache(async (cache) => {

  await withoutLab(cache, undefined, (entry) => {

    const hint = /for one34_code, FIRMWARE_PATH names a folder holding it, or `make firmware` fetches it from archive\.org/;

    assert.equal(entry.imagePath('one34_code'), undefined);
    assert.match(String(entry.skipUnless('one34_code').skip), hint);
    assert.match(String(entry.skipUnlessFirmwareFile(FIRMWARE_ARCHIVE.files[0]!.name).skip), /make firmware/);

    // An image archive.org does not hold gets no such line.
    assert.doesNotMatch(String(entry.skipUnless('h525_config').skip), /make firmware/);

  });

}));

test('a copy whose checksum is wrong is not used, from the cache or from a given folder', withCache(async (cache) => {

  const given = join(cache, 'given');

  mkdirSync(given);
  writeFileSync(cachedImageFile('one34_code', cache), IMAGE);
  writeFileSync(cachedImageFile('one34_code', given), IMAGE);
  writeFileSync(cachedFilePath(FIRMWARE_ARCHIVE.files[0]!.name, given), FILE);

  await withoutLab(cache, given, (entry) => {
    assert.equal(entry.imagePath('one34_code'), undefined);
    assert.deepEqual(entry.imagePaths('one34_code'), []);
    assert.equal(entry.firmwareFilePath(FIRMWARE_ARCHIVE.files[0]!.name), undefined);
  });

}));

test('without the lab the cache\'s verified copy is read', skipUnless('one34_code'), withCache(async (cache) => {

  // The copy the lab's table resolves to, placed in the cache, stands for one the step fetched: the same bytes.
  copyFileSync(imagePath('one34_code')!, cachedImageFile('one34_code', cache));

  await withoutLab(cache, undefined, (entry) => {
    assert.equal(entry.imagePath('one34_code'), cachedImageFile('one34_code', cache));
    assert.deepEqual(entry.imagePaths('one34_code'), [cachedImageFile('one34_code', cache)]);
    assert.equal(entry.skipUnless('one34_code').skip, false);
  });

}));

test('a folder given holding a verified copy answers before the cache', skipUnless('one34_code'), withCache(async (cache) => {

  const given = join(cache, 'given');

  mkdirSync(given);
  copyFileSync(imagePath('one34_code')!, cachedImageFile('one34_code', given));
  copyFileSync(imagePath('one34_code')!, cachedImageFile('one34_code', cache));

  await withoutLab(cache, given, (entry) => {
    assert.equal(entry.imagePath('one34_code'), cachedImageFile('one34_code', given));
    assert.deepEqual(entry.imagePaths('one34_code'), [cachedImageFile('one34_code', given)]);
  });

}));
