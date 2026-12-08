/**
 * The examples of the API guide on the website, `reference/sdk/guide.md`, each run as the program it is.
 *
 * **Why they are run and not only typechecked.** An example is the one piece of the documentation a reader copies,
 * so one that stopped working is worse than none: it fails in their application rather than here. Each example states
 * what it shows with `assert`, so running it is its test, and the guide shows the file itself, which
 * `packages/lab/bin/api-reference.ts` fills into the page and `packages/lab/test/api-reference.test.ts` holds equal.
 *
 * **Each in a process of its own**, as an application is: an example that imports the config package's Node entry
 * supplies the fonts process wide, which would change what another example's check reports if they shared one.
 * They need no lab and no remote: the documents they start from are in `examples/documents/`, and the remote is the
 * pretend one.
 *
 * **The documents are copies, held equal to what they copy.** A reader copies the examples' folder, so the documents
 * the examples open sit in it rather than in the config package's tests, which a released package does not carry;
 * each copy is the SDK's own test setup of the same name, and a test here fails the moment the two differ.
 *
 * **The read of a remote on the cable is a function and not a program**, `examples/read-attached.ts`, since running
 * it would open a remote. It is typechecked with the rest, and called here with a pretend remote in place of the
 * cable, the same function an application calls. So is the adoption of one, `examples/adopt-attached.ts`, and of a
 * Harmony Touch, `examples/adopt-touch.ts`, which is a write and is called here without the switches, so its refusal
 * before anything is opened is what is run; the run that acts is `test/write/adopt-touch.test.ts`'s. And so is the
 * document made for the remote on the cable, `examples/attached.ts`, called with a pretend list in place of
 * `listAttached`, which would list the real bus; `test/read/attached.test.ts` runs `listAttached` itself over a
 * pretend bus.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const EXAMPLES = new URL('../../examples/', import.meta.url);

/** The modules the examples share, imported by them and not programs of their own. */
const SHARED = ['adopt-attached.ts', 'adopt-touch.ts', 'attached.ts', 'library.ts', 'read-attached.ts'];

const programs = readdirSync(EXAMPLES).filter((name) => name.endsWith('.ts') && !SHARED.includes(name)).sort();

/** The documents the examples start from, each a copy of the SDK's own test setup of the same name. */
const DOCUMENTS = ['one-test.json', 'touch-test.json'];

test('the examples are the ones the guide is written around, so one added or dropped shows in this diff', () => {
  assert.deepEqual(programs, [
    'add-device.ts',
    'build.ts',
    'change.ts',
    'check.ts',
    'create.ts',
    'firmware.ts',
    'first.ts',
    'imports.ts',
    'keys.ts',
    'learn.ts',
    'live-settings.ts',
    'model.ts',
    'read.ts',
    'saved-delays.ts',
    'subscreens.ts',
    'sync.ts',
  ]);
});

// Side by side, since three of them build a Harmony One's configuration and take seconds each.
test('every example runs to its end, every assertion in it holding', { concurrency: true }, async (t) => {
  await Promise.all(programs.map((name) => t.test(name, async () => {
    try {
      await promisify(execFile)(process.execPath, [fileURLToPath(new URL(name, EXAMPLES))]);
    } catch (error) {
      assert.fail(`${name} failed:\n${(error as { stderr?: string }).stderr ?? String(error)}`);
    }
  })));
});

test('the documents the examples start from are exactly the copies, each equal to the test setup it copies', () => {
  assert.deepEqual(readdirSync(new URL('documents/', EXAMPLES)).sort(), DOCUMENTS);
  for (const name of DOCUMENTS) {
    const copy = readFileSync(new URL(`documents/${name}`, EXAMPLES), 'utf8');
    const reference = readFileSync(new URL(`../../../config/test/references/${name}`, import.meta.url), 'utf8');
    assert.equal(copy, reference, `examples/documents/${name} differs from packages/config/test/references/${name}`);
  }
});

test('the read of a remote on the cable reads a pretend remote handed in its place, and lets it go', async () => {
  const { readRemote } = await import('../../examples/read-attached.ts');
  const { pretendReader, pretendRemote } = await import('@freeharmony-sdk/remote/write');
  const { recipe } = await import('@freeharmony-sdk/config/node');
  const remote = pretendRemote({ model: { name: 'Harmony One' }, holds: recipe.create({ name: 'Harmony One' }) });
  let closed = 0;
  const read = await readRemote(async () => ({ ...pretendReader(remote), close: async () => { closed += 1; } }));
  assert.equal(read.profile.model, 'Harmony One');
  assert.ok(read.bytes.length > 0);
  assert.equal(closed, 1);
  // And let go when the read fails: a pretend remote told to fail its next read.
  const failing = pretendRemote({ model: { name: 'Harmony One' }, holds: recipe.create({ name: 'Harmony One' }), failIn: 'read' });
  await assert.rejects(readRemote(async () => ({ ...pretendReader(failing), close: async () => { closed += 1; } })));
  assert.equal(closed, 2);
});

test('the adoption of a remote on the cable adopts a pretend remote handed in its place, into a record a sync takes', async () => {
  const { adoptAttached, adoptedRemote } = await import('../../examples/adopt-attached.ts');
  const { pretendReader, pretendRemote } = await import('@freeharmony-sdk/remote/write');
  const { recipe } = await import('@freeharmony-sdk/config/node');
  const remote = pretendRemote({ model: { name: 'Harmony One' }, holds: recipe.create({ name: 'Harmony One' }) });
  let closed = 0;
  const stored = await adoptAttached(async () => ({ ...pretendReader(remote), close: async () => { closed += 1; } }));
  assert.equal(closed, 1);
  const record = JSON.parse(stored) as { model: string; backup: { kind: string } };
  assert.equal(record.model, 'Harmony One');
  assert.equal(record.backup.kind, 'region');
  const found = { vendorId: 0x046d, productId: 0xc11f, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: 0 };
  const attached = adoptedRemote(found, stored, () => {});
  assert.equal(attached.keeper.kind, 'adopted');
  // A stored record with a byte of its backup changed is found damaged before a sync is offered.
  const damaged = stored.replace(/"base64":"(.)/, (_whole, first: string) => `"base64":"${first === 'A' ? 'B' : 'A'}`);
  assert.notEqual(damaged, stored);
  assert.throws(() => adoptedRemote(found, damaged, () => {}), /digest|SHA|differ|record/i);
});

test('the adoption of a Harmony Touch is refused without the switches before anything is opened, and a stored record of one is handed to a sync', async () => {
  const { adoptTheTouch, adoptedTouch } = await import('../../examples/adopt-touch.ts');
  const { RailError } = await import('@freeharmony-sdk/usb/rails');
  let opened = 0;
  await assert.rejects(adoptTheTouch('/nonexistent/never-made', async () => {
    opened += 1;
    throw new Error('never opened');
  }), RailError);
  assert.equal(opened, 0);

  // A record of a Touch as an adoption gives one, made up: the six documents by address and tag.
  const { documentsContent, ADOPTION_RECORD_KIND, ADOPTION_RECORD_VERSION } = await import('../../src/adoption.ts');
  const { harmonyTouch } = await import('@freeharmony-sdk/config/build');
  const documents = harmonyTouch.CONFIGURATION_DOCUMENTS.map((key, i) => ({ key, uri: `harmony://Account/1/${key}`, etag: `tag-${i}` }));
  const stored = JSON.stringify({
    kind: ADOPTION_RECORD_KIND, version: ADOPTION_RECORD_VERSION, model: 'Harmony Touch', skin: 99, architecture: 17,
    firmware: '4.15.330', unit: '0123456789abcdef'.repeat(4), backup: documentsContent(documents),
  });
  const found = { vendorId: 0x046d, productId: 0xc12b, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: 0x1099 };
  const attached = adoptedTouch(found, stored, () => '/nonexistent/never-made', () => {});
  assert.equal(attached.keeper.kind, 'adopted-document');
  // A stored record with its digest changed is found damaged before a sync is offered.
  const damaged = stored.replace(/"sha256":"(.)/, (_whole, first: string) => `"sha256":"${first === 'a' ? 'b' : 'a'}`);
  assert.notEqual(damaged, stored);
  assert.throws(() => adoptedTouch(found, damaged, () => '', () => {}), /digest|SHA|differ|record/i);
});

test('the document for the remote on the cable is made for the model its listing answers, and a remote with none says why', async () => {
  const { documentForAttached } = await import('../../examples/attached.ts');
  const { remoteModel } = await import('@freeharmony-sdk/remote/adopt');
  const found = { vendorId: 0x046d, productId: 0xc122, path: 'pretend:650', product: 'Harmony Remote 0-0.4.0', manufacturer: 'Harmony Remote', release: 0x1074 };
  const model = remoteModel(74)!;
  const listed = { found, opener: 'openHarmony' as const, skin: 74, firmware: undefined, name: model.name, model, adoption: model.adoption };
  const { document } = await documentForAttached(async () => [listed]);
  assert.deepEqual(document.model, { name: 'Harmony 650 EMEA', skin: 74 });
  // A Harmony 300 before it is adopted has no model, and the sentence it is listed with is what is thrown.
  const h300 = { ...listed, found: { ...found, productId: 0xc124, release: 0x1078 }, opener: 'openFileBasedRemote' as const, skin: 78, name: 'Harmony 300', model: undefined, message: 'a Harmony 300 says which of its printings it is only once it is read' };
  await assert.rejects(documentForAttached(async () => [h300]), /only once it is read/);
  await assert.rejects(documentForAttached(async () => []), /0 remotes are attached/);
});
