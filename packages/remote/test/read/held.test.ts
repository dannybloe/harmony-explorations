/**
 * **What a remote holds is read by one function whatever the model**, `readHeld`: a configuration out of flash and a
 * Harmony 300 or 350's file come back as the same thing, a whole container with the model the remote says it is, from
 * a remote on the cable and from a pretend one alike; and a Harmony Touch, whose documents no read gives back, is
 * refused by name. No remote is touched by any of this: the remotes on the cable are the stand ins of the write
 * tests, and every identity is made up.
 *
 * **What is claimed.**
 *
 * * A pretend Harmony One, a pretend Harmony 350 and a pretend Harmony 300 each read as the configuration their
 *   document builds to, byte for byte, with our record naming that document, which it matches. **The control** is the build itself:
 *   the bytes compared are built here, apart from the pretend remote, at the moment it builds at.
 * * A pretend Harmony 350 is adopted through its files, as one on the cable is, which nothing offered before a
 *   pretend remote gave its files.
 * * A remote on the cable is opened, read and closed, by either way, and closed when the read fails too.
 * * A Harmony Touch, pretend or on the cable, is refused with `DocumentsNotReadError` where no adoption record is
 *   given, on the cable after its identity file alone; a remote that holds nothing and a read that stops are a
 *   `ReadError` that is not that one.
 * * **Given its adoption record**, a Harmony Touch reads as the six documents the record holds, from what the last
 *   sync left over what the adoption read back; on the cable only after its identity file names the record's unit.
 *   **The controls**: the record of another unit is refused as a `ReadError` that is no `DocumentsNotReadError`, a
 *   record of another model and one holding no body of a document are refused naming what is missing and how to get
 *   it, and a record whose read back is still queued says to take the adoption up.
 * * **The favourites documents the record holds are given beside the six**, in a field of their own, so the six a
 *   takeover begins from are what they were; each as the record holds it, one with no body included, an empty list
 *   given as empty and a record stating none given none. **The control** is the same record without them.
 *
 * **What is not claimed.** Anything a remote does: that is the bench's to show.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { buildFromRecipe, matchRecord, recipe, type OurRecord, type Recipe } from '@freeharmony-sdk/config/node';
import { FakeFileRemote } from '@freeharmony-sdk/testkit/fake-file-remote';
import { NOMINAL_FLASH_SIZE } from '@freeharmony-sdk/usb/write';
import { CONFIG_REGION_BASE } from '@freeharmony-sdk/usb/rails';

import { unitIdentityFromSerial, unitIdentityText } from '@freeharmony-sdk/usb';

import {
  ADOPTION_RECORD_KIND,
  ADOPTION_RECORD_VERSION,
  adoptFiles,
  bytesOfContent,
  documentsContent,
  type AdoptedDocument,
  type AdoptionRecord,
} from '../../src/adoption.ts';
import { ReadError } from '../../src/index.ts';
import { DocumentsNotReadError, pretendFileReader, pretendRemote, readHeld } from '../../src/write.ts';
import { FakeClassicRemote, identityFor } from '../write/fake-classic-remote.ts';

const ONE = { name: 'Harmony One', skin: 54 };
const H350 = { name: 'Harmony 350' };
const H300 = { name: 'Harmony 300' };
const TOUCH = { name: 'Harmony Touch' };

/** The moment a pretend remote builds what it is made holding, where it is given none. */
const HELD_AT = '2026-01-01T00:00:00';

/**
 * What a document builds to, apart from any pretend remote: the document given, or a new one for the model. A document
 * of its own, since every new document has an id of its own, which our record carries.
 */
function built(of: { readonly name: string; readonly skin?: number } | Recipe): Uint8Array {
  const document = 'devices' in of ? of : recipe.create(of);
  const result = buildFromRecipe(document, { builtAt: HELD_AT });
  assert.equal(result.kind, 'configuration');
  return (result as { bytes: Uint8Array }).bytes;
}

/** A remote found on the cable, by its product id. */
const found = (productId: number) => ({
  vendorId: 0x046d, productId, path: undefined, product: undefined, manufacturer: undefined, release: undefined,
});

test('a pretend Harmony One reads as the configuration its document builds to, with our record naming the document', async () => {
  const document = recipe.create(ONE);
  const progress: number[] = [];
  const held = await readHeld(pretendRemote({ model: ONE, holds: document }), { onProgress: (p) => progress.push(p.done) });
  assert.deepEqual([held.kind, held.model, held.skin, held.architecture, held.kept], ['configuration', 'Harmony One', 54, 12, 'flash']);
  assert.deepEqual(held.bytes, built(document));
  assert.equal(held.record?.kind, 'record');
  assert.equal(matchRecord(held.record as OurRecord, document), 'same-document');
  assert.equal(progress.at(-1), held.bytes.length);
});

for (const [model, skin] of [[H350, 0x68], [H300, 79]] as const) {
  test(`a pretend ${model.name} reads as the file its document builds to, whole with its end marker`, async () => {
    const document = recipe.create(model);
    const progress: number[] = [];
    const held = await readHeld(pretendRemote({ model, holds: document }), { onProgress: (p) => progress.push(p.done) });
    assert.deepEqual([held.kind, held.model, held.skin, held.architecture, held.kept], ['configuration', model.name, skin, 16, 'file']);
    assert.deepEqual(held.bytes, built(document));
    assert.equal(held.record?.kind, 'record');
    assert.equal(matchRecord(held.record as OurRecord, document), 'same-document');
    // The file's progress is its read's, the bytes in hand of the size the remote stated, which leaves the end marker
    // off: one piece, since a request brings up to 1984 bytes.
    assert.deepEqual(progress, [held.bytes.length - 4]);
  });
}

test('a pretend Harmony 350 is adopted through its files, and two of them are two units', async () => {
  const document = recipe.create(H350);
  const first = await adoptFiles(pretendFileReader(pretendRemote({ model: H350, holds: document })));
  const second = await adoptFiles(pretendFileReader(pretendRemote({ model: H350, holds: recipe.create(H350) })));
  assert.deepEqual([first.model, first.architecture, first.backup.kind], ['Harmony 350', 16, 'file']);
  assert.deepEqual(bytesOfContent(first.backup), built(document));
  assert.notEqual(first.unit, second.unit);
});

test('a pretend remote that holds nothing, and a read that stops, are a ReadError; the read after the stop is whole', async () => {
  for (const model of [ONE, H350]) {
    await assert.rejects(readHeld(pretendRemote({ model })), (error) => error instanceof ReadError && !(error instanceof DocumentsNotReadError));
    const document = recipe.create(model);
    const stops = pretendRemote({ model, holds: document, failIn: 'read' });
    await assert.rejects(readHeld(stops));
    assert.deepEqual((await readHeld(stops)).bytes, built(document));
  }
});

test('a pretend file reader is a Harmony 300 or 350\'s alone, and gives no file but the three a read asks for', async () => {
  assert.throws(() => pretendFileReader(pretendRemote({ model: ONE })), ReadError);
  assert.throws(() => pretendFileReader(pretendRemote({ model: TOUCH })), ReadError);
  await assert.rejects(pretendFileReader(pretendRemote({ model: H350 }))('/sys/reboot'), ReadError);
});

test('a Harmony One on the cable is opened, read and closed, and closed when the read fails', async () => {
  const bytes = built(ONE);
  const flash = new Uint8Array(NOMINAL_FLASH_SIZE[12]!).fill(0xff);
  flash.set(bytes, CONFIG_REGION_BASE[12]!);
  const remote = new FakeClassicRemote({ architecture: 12, firmware: 0x34, flash, identity: identityFor(1), skin: 54 });
  const held = await readHeld({ kind: 'attached', found: found(0xc121), openFlash: async () => remote });
  assert.deepEqual([held.model, held.kept], ['Harmony One', 'flash']);
  assert.deepEqual(held.bytes, bytes);
  assert.equal(remote.closed, true);

  const empty = new FakeClassicRemote({
    architecture: 12, firmware: 0x34, flash: new Uint8Array(NOMINAL_FLASH_SIZE[12]!).fill(0xff), identity: identityFor(1), skin: 54,
  });
  await assert.rejects(readHeld({ kind: 'attached', found: found(0xc121), openFlash: async () => empty }), ReadError);
  assert.equal(empty.closed, true);
});

test('a product the read knows no base for is refused before anything is opened', async () => {
  let opened = 0;
  const openFlash = async (): Promise<never> => { opened += 1; throw new Error('opened'); };
  await assert.rejects(readHeld({ kind: 'attached', found: found(0xc11f), openFlash }), ReadError);
  assert.equal(opened, 0);
});

test('a Harmony 350 on the cable is read as its file, and a Harmony Touch is refused on its identity file alone', async () => {
  const bytes = built(H350);
  const h350 = new FakeFileRemote({ sysinfo: 'arch 10\nskin 68\nfw_ver 1.4.0\nlink_packet_length 64\n', guid: identityFor(3), usercfg: bytes });
  const progress: string[] = [];
  const held = await readHeld({ kind: 'attached', found: found(0xc124), openFile: async () => h350 }, {
    onProgress: (p) => progress.push(`${p.done}/${p.total}`),
  });
  assert.deepEqual([held.model, held.skin, held.kept], ['Harmony 350', 0x68, 'file']);
  assert.deepEqual(held.bytes, bytes);
  // Told as the pretend remote tells it: the bytes in hand of the size the remote stated, its end marker left off.
  assert.deepEqual(progress, [`${bytes.length - 4}/${bytes.length - 4}`]);

  const touch = new FakeFileRemote({ sysinfo: 'arch 11\nskin 63\nfw_ver 4.15.330\n', guid: identityFor(4), usercfg: new Uint8Array(0) });
  await assert.rejects(readHeld({ kind: 'attached', found: found(0xc12b), openFile: async () => touch }), DocumentsNotReadError);
});

test('a pretend Harmony Touch is refused by name, with nothing read', async () => {
  await assert.rejects(readHeld(pretendRemote({ model: TOUCH })), (error) => error instanceof DocumentsNotReadError
    && /adoption record/.test((error as Error).message));
});

/** The six documents' keys, in the order the remote asks for them. */
const SIX = ['ActivityList', 'DeviceList', 'MapList', 'Context', 'Settings', 'ProtocolList'];

/** A made up serial of a Touch, and a second one. */
const SERIAL = 'TOUCH-READ-HELD-1';
const OTHER_SERIAL = 'TOUCH-READ-HELD-2';

/** Each of the six as a record holds it: a made up address and tag, and a small body naming the document. */
function sixDocuments(without: readonly string[] = []): AdoptedDocument[] {
  return SIX.map((key) => ({
    key,
    uri: `harmony://made-up/${key}`,
    etag: `tag-${key}`,
    ...(without.includes(key) ? {} : { resource: { made: key } }),
  }));
}

/** A Touch's adoption record of the unit `serial` holding `documents`, and `written` over them where given. */
function touchRecord(
  serial: string,
  documents: readonly AdoptedDocument[],
  more: Partial<AdoptionRecord> = {},
): AdoptionRecord {
  return {
    kind: ADOPTION_RECORD_KIND,
    version: ADOPTION_RECORD_VERSION,
    model: 'Harmony Touch',
    skin: 0x63,
    architecture: 17,
    firmware: '4.15.330',
    unit: unitIdentityText(unitIdentityFromSerial(serial)),
    backup: documentsContent(documents),
    ...more,
  };
}

/** A Touch on the cable whose identity file states `serial`. */
function touchOnTheCable(serial: string): FakeFileRemote {
  return new FakeFileRemote({
    sysinfo: `arch 11\nskin 63\nfw_ver 4.15.330\nserial_number ${serial}\n`,
    guid: identityFor(5),
    usercfg: new Uint8Array(0),
  });
}

test('a pretend Harmony Touch given its record reads as the six documents the record holds, the last sync\'s over the backup', async () => {
  const record = touchRecord(SERIAL, sixDocuments());
  const held = await readHeld(pretendRemote({ model: TOUCH }), { record });
  assert.equal(held.kind, 'documents');
  const documents = held as Extract<typeof held, { kind: 'documents' }>;
  assert.deepEqual([documents.model, documents.skin, documents.architecture], ['Harmony Touch', 0x63, 17]);
  assert.deepEqual(Object.keys(documents.documents).sort(), [...SIX].sort());
  assert.deepEqual(documents.documents['Settings'], { made: 'Settings' });

  // What the last sync wrote is what the remote holds, so it is read in place of the backup.
  const written = sixDocuments().map((one) => (one.key === 'Settings' ? { ...one, resource: { made: 'written' } } : one));
  const after = await readHeld(pretendRemote({ model: TOUCH }), { record: { ...record, written: documentsContent(written) } });
  assert.deepEqual((after as typeof documents).documents['Settings'], { made: 'written' });
});

test('a Touch\'s record gives its favourites documents beside the six, as it holds them, and the six as without them', async () => {
  const favourites: AdoptedDocument[] = [
    { key: 'user favourites', uri: 'content://1.0/user;made-up', etag: 'run-tag', resource: { preferences: {} } },
    { key: 'line up', uri: 'content://1.0/service/made-up' },
  ];
  const without = touchRecord(SERIAL, sixDocuments());
  const read = async (record: AdoptionRecord): Promise<Extract<Awaited<ReturnType<typeof readHeld>>, { kind: 'documents' }>> => {
    const held = await readHeld(pretendRemote({ model: TOUCH }), { record });
    assert.equal(held.kind, 'documents');
    return held as Extract<typeof held, { kind: 'documents' }>;
  };

  const held = await read({ ...without, favourites: documentsContent(favourites) });
  // Held as the record stores them, ordered by kind; the one with no body is given without one.
  assert.deepEqual(held.favourites, [favourites[1], favourites[0]]);
  assert.deepEqual(Object.keys(held.documents).sort(), [...SIX].sort());
  assert.deepEqual(held.documents, (await read(without)).documents);

  assert.deepEqual((await read({ ...without, favourites: documentsContent([]) })).favourites, []);
  // The control: a record stating none gives none.
  assert.equal((await read(without)).favourites, undefined);
  assert.equal('favourites' in (await read(without)), false);
});

test('a Touch\'s record gives the pictures it lists beside the six, by address and tag, and a record listing none gives none', async () => {
  const pictures = [{ uri: 'content-image://made-up/background', etag: 'picture-tag' }, { uri: 'content-image://made-up/twin' }];
  const without = touchRecord(SERIAL, sixDocuments());
  const read = async (record: AdoptionRecord): Promise<Extract<Awaited<ReturnType<typeof readHeld>>, { kind: 'documents' }>> => {
    const held = await readHeld(pretendRemote({ model: TOUCH }), { record });
    assert.equal(held.kind, 'documents');
    return held as Extract<typeof held, { kind: 'documents' }>;
  };

  const held = await read({ ...without, pictures });
  assert.deepEqual(held.pictures, pictures);
  assert.deepEqual(held.documents, (await read(without)).documents);
  assert.deepEqual((await read({ ...without, pictures: [] })).pictures, []);
  // The control: a record that does not list them gives no list, rather than an empty one.
  assert.equal('pictures' in (await read(without)), false);
});

test('a Touch\'s record holding no body of a document, or of another model, is refused saying what is missing and how to get it', async () => {
  const lacking = touchRecord(SERIAL, sixDocuments(['MapList']));
  await assert.rejects(readHeld(pretendRemote({ model: TOUCH }), { record: lacking }), (error) => error instanceof DocumentsNotReadError
    && /no body of MapList/.test((error as Error).message) && /adopt it again/.test((error as Error).message));
  const queued = { ...lacking, readBackQueued: { key: 'MapList', uri: 'harmony://made-up/MapList' } };
  await assert.rejects(readHeld(pretendRemote({ model: TOUCH }), { record: queued }), (error) => error instanceof DocumentsNotReadError
    && /take the adoption up/.test((error as Error).message));
  const another = { ...touchRecord(SERIAL, sixDocuments()), model: 'Harmony 350' };
  await assert.rejects(readHeld(pretendRemote({ model: TOUCH }), { record: another }), (error) => error instanceof DocumentsNotReadError
    && /Harmony 350's/.test((error as Error).message));
});

test('a Harmony Touch on the cable given its record reads as the record\'s documents, and the record of another unit is refused', async () => {
  const record = touchRecord(SERIAL, sixDocuments());
  const held = await readHeld({ kind: 'attached', found: found(0xc12b), openFile: async () => touchOnTheCable(SERIAL) }, { record });
  assert.equal(held.kind, 'documents');
  assert.deepEqual(Object.keys((held as Extract<typeof held, { kind: 'documents' }>).documents).sort(), [...SIX].sort());

  // The control: the same record against another unit is refused, and not as documents not read.
  const other = touchOnTheCable(OTHER_SERIAL);
  await assert.rejects(readHeld({ kind: 'attached', found: found(0xc12b), openFile: async () => other }, { record }), (error) => error instanceof ReadError
    && !(error instanceof DocumentsNotReadError) && /not the unit/.test((error as Error).message));
});

test('a remote whose configuration is read is read whatever record is given', async () => {
  const document = recipe.create(H350);
  const held = await readHeld(pretendRemote({ model: H350, holds: document }), { record: touchRecord(SERIAL, sixDocuments()) });
  assert.equal(held.kind, 'configuration');
});
