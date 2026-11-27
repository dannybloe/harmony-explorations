/**
 * Adopting a user's own remote, decision 47: its identity and its whole configuration read twice into a record the
 * application keeps, against stand ins for the remote, with made up identities. Nothing here opens a remote, and
 * adoption sends nothing that changes one, so every run is in this process with no flag set.
 *
 * **What is claimed.**
 *
 * * **A record holds the model, the unit and the whole backup**: the region a configuration write may reach, from the
 *   configuration's base to the writable ceiling, byte for byte what the remote holds, and nothing at or above the
 *   ceiling; for a Harmony 300 or 350 the configuration file whole, its end marker put back.
 * * **Two reads that differ are refused**, in the part of the region past the configuration as well, where a read's
 *   own checks see nothing; the control is the same remote read with nothing changed between the reads.
 * * **An identity of filler is refused**, as `sameUnit` refuses it, and so is a model the libraries take no record of,
 *   the Harmony Touch with its own words, each with a control that adopts.
 * * **A record round trips through JSON** and is read back as itself; a stored record that is damaged, of another
 *   kind or version, or whose identity tells no unit apart is refused by `readAdoptionRecord`, the undamaged one read.
 * * **A pretend remote is adopted as a remote on the cable is**, each one a unit of its own.
 * * **What a backup does not hold is stated per model before any adoption**, with nothing opened: nothing for every
 *   adoptable model but the Harmony Touch, whose pictures are left out; no answer for a model no record is taken of.
 *
 * **What is not claimed.** Anything about a remote: the stand ins serve bytes from arrays, and whether a unit's two
 * reads come back identical is the bench's to show.
 */
import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';

import { buildFromRecipe, recipe } from '@freeharmony-sdk/config/node';
import { TRAILER_CHECKSUM_OFFSET, trailerChecksum } from '@freeharmony-sdk/config/internal';
import { unitIdentityText } from '@freeharmony-sdk/usb';
import { IDENTITY_BYTES } from '@freeharmony-sdk/usb/internal';
import { CONFIG_REGION_BASE, ERASE_BLOCK_SIZE, WRITABLE_CEILING } from '@freeharmony-sdk/usb/rails';
import { NOMINAL_FLASH_SIZE } from '@freeharmony-sdk/usb/write';

import {
  ADOPTABLE_MODELS,
  ADOPTION_RECORD_KIND,
  AdoptionError,
  adoptRemote,
  leftOutOfBackup,
  readAdoptionRecord,
  type AdoptionRecord,
} from '../../src/adopt.ts';
import { adoptFiles, bytesOfContent, documentsContent } from '../../src/adoption.ts';
import { profileFor } from '../../src/index.ts';
import { pretendReader, pretendRemote } from '../../src/write.ts';
import { FakeClassicRemote, identityFor } from '../write/fake-classic-remote.ts';

const ONE = { name: 'Harmony One', skin: 54 };
const BASE = CONFIG_REGION_BASE[12]!;
const BLOCK = ERASE_BLOCK_SIZE[12]!;

/** The empty Harmony One setup's configuration, built once. */
const HELD = (buildFromRecipe(recipe.create(ONE), { builtAt: '2026-11-01T08:00:00' }) as { bytes: Uint8Array }).bytes;

/**
 * A Harmony One's flash holding the empty setup, a block of remains of `0x5a` above it and a pattern elsewhere, and a
 * stand in over it: unit 1 unless another identity is given, skin 54 unless another is.
 */
function aOne(options: { readonly identity?: Uint8Array; readonly skin?: number; readonly architecture?: number } = {}) {
  const flash = new Uint8Array(NOMINAL_FLASH_SIZE[12]!).fill(0x3c);
  const region = new Uint8Array((Math.ceil(HELD.length / BLOCK) + 1) * BLOCK).fill(0x5a);
  region.set(HELD, 0);
  flash.set(region, BASE);
  const remote = new FakeClassicRemote({
    architecture: options.architecture ?? 12,
    firmware: 0x34,
    flash,
    identity: options.identity ?? identityFor(1),
    skin: options.skin ?? 54,
  });
  return { flash, remote };
}

/** What an adoption refusal carries as data, so a test asserts the reason and not the words. */
const reasonOf = (error: unknown): string => (error instanceof AdoptionError ? error.reason : `not an adoption refusal: ${String(error)}`);

test('a Harmony One is adopted: its model, its unit, and the whole region a write may reach, byte for byte', async () => {
  const { flash, remote } = aOne();
  const record = await adoptRemote(remote, profileFor(0xc121));

  assert.equal(record.kind, ADOPTION_RECORD_KIND);
  assert.deepEqual(
    [record.model, record.skin, record.architecture, record.firmware, record.unit],
    ['Harmony One', 54, 12, '3.4', unitIdentityText(identityFor(1))],
  );
  assert.equal(record.written, undefined, 'a record fresh from an adoption holds the backup and nothing written');

  // From the base to the writable ceiling: the configuration, the block of remains above it and the pattern up to
  // where the stored application firmware sits, so a later configuration of any length erases only blocks it holds.
  const backup = bytesOfContent(record.backup);
  assert.equal(record.backup.kind === 'region' && record.backup.address, BASE);
  assert.equal(backup.length, WRITABLE_CEILING[12]! - BASE);
  assert.deepEqual(backup, flash.subarray(BASE, WRITABLE_CEILING[12]!));

  // Nothing that changes a remote was sent.
  assert.deepEqual(remote.calls.filter((call) => /^(erase|write|invalidate|reset)/.test(call)), []);
});

/** A One whose flash changes one byte at `at` while its identity is read, between the two reads of an adoption. */
function changingBetweenReads(at: number) {
  const { flash, remote } = aOne();
  const identity = remote.readUnitIdentity.bind(remote);
  remote.readUnitIdentity = async () => {
    flash[at] = flash[at]! ^ 0xff;
    return identity();
  };
  return remote;
}

test('the backup stops at the writable ceiling: a byte above it is not read, and the last byte below it is', async () => {
  // The first byte of the stored application firmware changing between the reads is not seen, since neither read
  // reaches it; the last byte of the region changing is, which is the control that the comparison runs that far.
  await adoptRemote(changingBetweenReads(WRITABLE_CEILING[12]!), profileFor(0xc121));
  await assert.rejects(
    adoptRemote(changingBetweenReads(WRITABLE_CEILING[12]! - 1), profileFor(0xc121)),
    (error) => reasonOf(error) === 'reads-differ',
  );
});

test('two reads that differ are refused, past the configuration\'s end as well, and two that agree are adopted', async () => {
  // A byte of the remains changes between the two reads, while the identity is read: the configuration reads back
  // whole and checked both times, so only the comparison of the two reads can see it.
  await assert.rejects(
    adoptRemote(changingBetweenReads(BASE + HELD.length + 3), profileFor(0xc121)),
    (error) => reasonOf(error) === 'reads-differ',
  );

  // The control: the same remote with nothing changed between the reads is adopted.
  await adoptRemote(aOne().remote, profileFor(0xc121));
});

test('an identity that changes between the reads is refused; the same identity read twice is the control', async () => {
  // Read once before the second read and once after it: another unit's the second time, as a remote swapped between.
  const { remote } = aOne();
  let reads = 0;
  remote.readUnitIdentity = async () => {
    reads += 1;
    return reads === 1 ? identityFor(1) : identityFor(2);
  };
  await assert.rejects(adoptRemote(remote, profileFor(0xc121)), (error) => reasonOf(error) === 'reads-differ');
  assert.equal(reads, 2);
  // The control: the stand in answers its own identity every time, and is adopted.
  await adoptRemote(aOne().remote, profileFor(0xc121));
});

test('an identity whose GUIDs are filler is refused, as sameUnit refuses it, and a unit of its own is adopted', async () => {
  const filler = new Uint8Array(IDENTITY_BYTES).fill(0xee);
  await assert.rejects(adoptRemote(aOne({ identity: filler }).remote, profileFor(0xc121)), (error) => reasonOf(error) === 'identity-not-readable');
  // The control is every other test here, unit 1; and another unit is another record.
  const other = await adoptRemote(aOne({ identity: identityFor(2) }).remote, profileFor(0xc121));
  assert.equal(other.unit, unitIdentityText(identityFor(2)));
});

test('a model the libraries take no record of is refused, by its profile before anything is read or by the skin it reports', async () => {
  // The Harmony 885's profile, refused before the remote is asked anything.
  const { remote } = aOne();
  await assert.rejects(adoptRemote(remote, profileFor(0xc110)), (error) => reasonOf(error) === 'model-not-built');
  assert.deepEqual(remote.calls, []);
  // A remote on the 600's architecture that reports the Harmony 555's skin, 48, a model no record is taken of.
  const h600 = profileFor(0xc122);
  const flash = new Uint8Array(NOMINAL_FLASH_SIZE[14]!).fill(0x3c);
  const held = (buildFromRecipe(recipe.create({ name: 'Harmony 600', skin: 71 }), { builtAt: '2026-11-01T08:00:00' }) as { bytes: Uint8Array }).bytes;
  flash.set(held, CONFIG_REGION_BASE[14]!);
  const asUnknown = new FakeClassicRemote({ architecture: 14, firmware: 0x02, flash, identity: identityFor(1), skin: 48 });
  await assert.rejects(adoptRemote(asUnknown, h600), (error) => reasonOf(error) === 'model-not-built');
  // The control: the same flash reporting the 600's skin is adopted as a Harmony 600.
  const as600 = new FakeClassicRemote({ architecture: 14, firmware: 0x02, flash, identity: identityFor(1), skin: 71 });
  assert.equal((await adoptRemote(as600, h600)).model, 'Harmony 600');
  // And a skin of another model on the One's own architecture is not the model the profile reads.
  await assert.rejects(adoptRemote(aOne({ skin: 71 }).remote, profileFor(0xc121)), (error) => reasonOf(error) === 'not-the-model');
});

test('a record round trips through JSON and reads back as itself', async () => {
  const record = await adoptRemote(aOne().remote, profileFor(0xc121));
  const stored = JSON.stringify(record);
  const read = readAdoptionRecord(JSON.parse(stored));
  assert.deepEqual(read, record);
  assert.equal(JSON.stringify(read), stored);
});

test('a stored record that is damaged, of another kind or version, or of no unit is refused, and the undamaged one read', async () => {
  const record = await adoptRemote(aOne().remote, profileFor(0xc121));
  const refused = (value: unknown): void => {
    assert.throws(() => readAdoptionRecord(value), (error) => reasonOf(error) === 'record-damaged');
  };
  const text = record.backup.base64;
  const at = Math.floor(text.length / 2);
  refused({ ...record, backup: { ...record.backup, base64: `${text.slice(0, at)}${text[at] === 'A' ? 'B' : 'A'}${text.slice(at + 1)}` } });
  refused({ ...record, backup: { ...record.backup, base64: text.slice(0, text.length - 4) } });
  refused({ ...record, kind: 'something else' });
  refused({ ...record, version: 2 });
  refused({ ...record, unit: 'ee'.repeat(32) });
  refused({ ...record, model: 'Harmony 885' });
  refused({ ...record, skin: 71 });
  // The moment of a write not yet whole is text or absent, and a record stating one reads back with it.
  refused({ ...record, builtAt: 20261115 });
  refused({ ...record, builtAt: '' });
  assert.equal(readAdoptionRecord({ ...record, builtAt: '2026-11-15T09:00:00' }).builtAt, '2026-11-15T09:00:00');
  refused(JSON.parse(JSON.stringify({ ...record, backup: undefined })) as unknown);
  // Favourites documents are a Harmony Touch's alone, and so is a list of pictures.
  refused({ ...record, favourites: documentsContent([]) });
  refused({ ...record, pictures: [] });
  // A backup a block short of the whole region, its digest made to match: undamaged bytes, and still refused, since a
  // write could erase a block it holds no copy of.
  const short = bytesOfContent(record.backup).subarray(0, -BLOCK);
  refused({
    ...record,
    backup: {
      ...record.backup,
      base64: Buffer.from(short).toString('base64'),
      sha256: createHash('sha256').update(short).digest('hex'),
    },
  });
  // The control: the record as it was.
  assert.deepEqual(readAdoptionRecord(JSON.parse(JSON.stringify(record))), record);
});

test('a pretend remote is adopted as a remote on the cable is, and two pretend remotes are two units', async () => {
  const first = pretendRemote({ model: ONE, holds: recipe.create(ONE) });
  const second = pretendRemote({ model: ONE, holds: recipe.create(ONE) });
  const read = pretendReader(first);
  const record = await adoptRemote(read.reader, read.profile);
  assert.deepEqual([record.model, record.firmware], ['Harmony One', '3.4']);
  const again = pretendReader(second);
  assert.notEqual((await adoptRemote(again.reader, again.profile)).unit, record.unit);
});

// ---------------------------------------------------------------------------------------------------
// The Harmony 300 and 350
// ---------------------------------------------------------------------------------------------------

/** The smallest whole container the family's rail takes, one byte of its body set to `value`, its checksum stated. */
function containerHolding(value: number): Uint8Array {
  const container = new Uint8Array(128);
  container.set([0x47, 0x53, 0x50, 0x4d], 0);
  new DataView(container.buffer).setUint32(4, 0x020000 + container.length - 4, true);
  container.set([0x4c, 0x57, 0x4a, 0x4c], 0x47);
  container[0x50] = value;
  container.set([0x50, 0x54, 0x59, 0x59], container.length - 4);
  new DataView(container.buffer).setUint16(container.length - TRAILER_CHECKSUM_OFFSET, trailerChecksum(container), true);
  return container;
}

/**
 * A Harmony 350's files: its identity file, `/sys/guid` and its configuration as a remote serves it, four bytes short
 * of the container. The container is the smallest the family's rail takes, made here: the magic, `end_addr`, the
 * header marker, the trailer checksum and the end marker.
 */
function a350(options: { readonly sysinfo?: string; readonly guid?: Uint8Array } = {}) {
  const container = containerHolding(0);
  const files = new Map<string, Uint8Array>([
    ['/sys/sysinfo', new TextEncoder().encode(options.sysinfo ?? 'arch 10\nskin 68\nfw_ver 1.4.0\nlink_packet_length 64\n')],
    ['/sys/guid', options.guid ?? identityFor(3)],
    ['/cfg/usercfg', container.subarray(0, container.length - 4)],
  ]);
  const asked: string[] = [];
  const read = async (path: string): Promise<Uint8Array> => {
    asked.push(path);
    const file = files.get(path);
    if (file === undefined) throw new Error(`no file ${path}`);
    return Uint8Array.from(file);
  };
  return { container, files, asked, read };
}

test('a Harmony 350 is adopted by its files: its identity, and its configuration whole with its end marker put back', async () => {
  const { container, asked, read } = a350();
  const record: AdoptionRecord = await adoptFiles(read);
  assert.deepEqual([record.model, record.skin, record.architecture, record.firmware], ['Harmony 350', 0x68, 16, '1.4.0']);
  assert.equal(record.unit, unitIdentityText(identityFor(3)));
  assert.equal(record.backup.kind, 'file');
  assert.deepEqual(bytesOfContent(record.backup), container);
  assert.deepEqual(asked, ['/sys/sysinfo', '/sys/guid', '/cfg/usercfg', '/cfg/usercfg']);
  assert.deepEqual(readAdoptionRecord(JSON.parse(JSON.stringify(record))), record);
});

test('a Harmony Touch is refused by a read on its identity file alone, in words that say it is adopted by a sync', async () => {
  const { asked, read } = a350({ sysinfo: 'arch 11\nskin 63\nfw_ver 4.15.330\n' });
  await assert.rejects(adoptFiles(read), (error) => reasonOf(error) === 'adopted-by-a-sync' && /adopted by a sync/.test((error as Error).message));
  assert.deepEqual(asked, ['/sys/sysinfo']);
});

test('a Harmony 350 whose two reads differ, or whose identity is filler, is refused, and the control is adopted', async () => {
  // The second read serves another whole configuration, each passing the family's own checks, so only the
  // comparison of the two can refuse it.
  const differing = a350();
  let reads = 0;
  const changing = async (path: string): Promise<Uint8Array> => {
    const bytes = await differing.read(path);
    if (path !== '/cfg/usercfg' || (reads += 1) !== 2) return bytes;
    return containerHolding(1).subarray(0, 124);
  };
  await assert.rejects(adoptFiles(changing), (error) => reasonOf(error) === 'reads-differ');
  await assert.rejects(adoptFiles(a350({ guid: new Uint8Array(64).fill(0xee) }).read), (error) => reasonOf(error) === 'identity-not-readable');
  assert.equal((await adoptFiles(a350().read)).model, 'Harmony 350');
});

test('what a backup leaves out is stated per model with nothing opened: nothing but a Harmony Touch\'s pictures', () => {

  const others = Object
    .keys(ADOPTABLE_MODELS)
    .filter((model) => model !== 'Harmony Touch');

  // Every other adoptable model's backup holds all the remote stores: the region a write may reach, or the file.
  for (const model of others) assert.deepEqual(leftOutOfBackup(model), [], model);

  const touch = leftOutOfBackup('Harmony Touch');

  assert.deepEqual(touch?.map((one) => one.kind), ['pictures']);
  assert.match(touch?.[0]?.message ?? '', /background.*activity pictures.*channel logos/);

  // The control: a model no record is taken of has no backup to leave anything out of, and is not told nothing.
  assert.equal(leftOutOfBackup('Harmony 885'), undefined);
  assert.equal(leftOutOfBackup(undefined), undefined);
  assert.equal(leftOutOfBackup('toString'), undefined);

});
