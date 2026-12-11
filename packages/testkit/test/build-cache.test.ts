/**
 * **The build cache answers only what a build would give**: `builtOnce` of `@freeharmony-sdk/testkit/build-cache`,
 * which the tests that look at a built configuration read their builds through.
 *
 * A kept answer that is out of date passes a test that should fail, so what is held here is when the cache answers
 * and when it builds: it answers for the same inputs and the same code, and builds for a changed document, a changed
 * option, a changed file of a package the build runs through, and a file that is not whole. Each test makes a
 * workspace and a folder of its own under the system's temporary folder, with a build that counts how often it ran,
 * so nothing here touches the workspace's own cache or depends on what it holds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { builtOnce, codeHash, NO_BUILD_CACHE } from '../src/build-cache.ts';

// This file is the cache's own test, so a run that switches the cache off for every other test still runs these
// with it on; the test of the switch sets it for itself.
delete process.env[NO_BUILD_CACHE];

/** What the made up build gives: a configuration's shape, bytes and what a build says beside them. */
interface Built {
  readonly kind: string;
  readonly bytes: Uint8Array;
  readonly cutNames: readonly { readonly name: string; readonly drawn: readonly string[] }[];
  readonly record?: { readonly id: string };
}

/** A workspace with one package of code, its tests and what is installed in it, and a folder for the cache. */
interface Place {
  readonly workspace: string;
  readonly folder: string;
}

/** The files of a made up workspace, by path. */
const FILES: Readonly<Record<string, string>> = {
  'package.json': '{ "name": "made-up" }',
  'pnpm-lock.yaml': 'lockfileVersion: 9',
  'packages/builder/package.json': '{ "name": "builder" }',
  'packages/builder/src/compose.ts': 'export const compose = 1;',
  'packages/builder/src/deep/draw.ts': 'export const draw = 2;',
  'packages/builder/fonts/face.ttf': 'not a font',
  'packages/builder/test/compose.test.ts': 'a test',
  'packages/builder/node_modules/installed/index.js': 'installed',
  'packages/builder/dist/compose.js': 'compiled',
  'packages/other/src/unrelated.ts': 'export const unrelated = 3;',
};

/** Every temporary folder a test made, removed when the tests end. */
const MADE: string[] = [];

test.after(() => {
  for (const folder of MADE) rmSync(folder, { recursive: true, force: true });
});

/** A fresh workspace holding `FILES`, with `changed` written over or beside them, and a fresh cache folder. */
function place(changed: Readonly<Record<string, string>> = {}): Place {

  const root = mkdtempSync(join(tmpdir(), 'build-cache-'));
  MADE.push(root);
  const workspace = join(root, 'workspace');

  for (const [path, text] of Object.entries({ ...FILES, ...changed })) {
    mkdirSync(dirname(join(workspace, path)), { recursive: true });
    writeFileSync(join(workspace, path), text);
  }

  return { workspace, folder: join(root, 'kept') };

}

/** The same files as `from` in a workspace of its own, with `changed` written over or beside them, on its cache. */
function copyOf(from: Place, changed: Readonly<Record<string, string>> = {}): Place {

  const root = mkdtempSync(join(tmpdir(), 'build-cache-'));
  MADE.push(root);
  const workspace = join(root, 'workspace');
  cpSync(from.workspace, workspace, { recursive: true });

  for (const [path, text] of Object.entries(changed)) {
    mkdirSync(dirname(join(workspace, path)), { recursive: true });
    writeFileSync(join(workspace, path), text);
  }

  return { workspace, folder: from.folder };

}

/** A build that counts its runs, and gives bytes made of its inputs so that two inputs never give the same. */
function counting(): { readonly runs: () => number; readonly ask: (at: Place, inputs: unknown) => Built } {

  let runs = 0;

  const ask = (at: Place, inputs: unknown): Built => builtOnce({
    kind: 'configuration',
    inputs,
    packages: ['builder'],
    folder: at.folder,
    workspace: at.workspace,
    build: () => {
      runs += 1;
      const digest = createHash('sha256').update(JSON.stringify(inputs) ?? 'nothing').digest();
      return {
        kind: 'configuration',
        bytes: new Uint8Array([...digest, runs]),
        cutNames: [{ name: 'Television', drawn: ['Televisi..'] }],
        record: { id: 'made-up' },
      };
    },
  });

  return { runs: () => runs, ask };

}

/** The files the cache keeps under a folder, as paths from it, partial ones included. */
function keptFiles(folder: string): string[] {

  if (!existsSync(folder)) return [];

  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1))
    .sort();

}

const DOCUMENT = {
  model: { name: 'Harmony 650' },
  devices: [{ name: 'LG TV', commands: ['PowerOn', 'Mute'] }],
};

const SOURCES = { builtAt: '2026-11-18T09:00:00', record: false };

test('the second ask for the same inputs runs no build and answers what the build gave, each caller its own copy', () => {

  const at = place();
  const build = counting();
  const first = build.ask(at, { document: DOCUMENT, sources: SOURCES });
  const second = build.ask(at, { document: structuredClone(DOCUMENT), sources: { ...SOURCES } });

  assert.equal(build.runs(), 1);
  assert.deepStrictEqual(second, first);

  // The bytes are the build's, the last of them the number of the one run, and the rest of the result came through.
  assert.equal(first.bytes.length, 33);
  assert.equal(first.bytes.at(-1), 1);
  assert.deepStrictEqual(first.cutNames, [{ name: 'Television', drawn: ['Televisi..'] }]);

  // Bytes as a build makes them, an array that starts its own buffer and fills it, on the miss and on the hit.
  for (const one of [first, second]) {
    assert.equal(Object.getPrototypeOf(one.bytes), Uint8Array.prototype);
    assert.deepEqual([one.bytes.byteOffset, one.bytes.buffer.byteLength], [0, 33]);
  }

  // A caller that changes what it was given changes no later answer.
  second.bytes.fill(0);
  assert.deepStrictEqual(build.ask(at, { document: DOCUMENT, sources: SOURCES }), first);
  assert.equal(build.runs(), 1);

  // One file was kept, and nothing was left beside it.
  assert.equal(keptFiles(at.folder).length, 1);

});

test('a changed document, a changed option, and an option stated as undefined where it was left out each run the build', () => {

  const at = place();
  const build = counting();
  const asked = { document: DOCUMENT, sources: SOURCES };
  build.ask(at, asked);

  const renamed = { ...DOCUMENT, devices: [{ ...DOCUMENT.devices[0], name: 'LG TV ' }] };
  const others: readonly unknown[] = [
    { document: renamed, sources: SOURCES },
    { document: DOCUMENT, sources: { ...SOURCES, record: true } },
    { document: DOCUMENT, sources: { ...SOURCES, builtAt: '2026-11-18T09:00:01' } },
    { document: DOCUMENT, sources: { ...SOURCES, activityHelp: false } },
    { document: DOCUMENT, sources: { ...SOURCES, activityHelp: undefined } },
    // What JSON writes alike and a build may not read alike: nothing and null, a number and its text.
    { document: DOCUMENT, sources: { ...SOURCES, activityHelp: null } },
    { document: DOCUMENT, sources: { ...SOURCES, record: 'false' } },
    { document: { ...DOCUMENT, devices: [...DOCUMENT.devices, undefined] }, sources: SOURCES },
    { document: { ...DOCUMENT, devices: [...DOCUMENT.devices, null] }, sources: SOURCES },
  ];

  for (const [index, other] of others.entries()) {
    const before = build.runs();
    const built = build.ask(at, other);
    assert.equal(build.runs(), before + 1, `case ${index} was answered from another's build`);
    // And asked again, each is answered from its own build.
    assert.deepStrictEqual(build.ask(at, other), built, `case ${index}`);
    assert.equal(build.runs(), before + 1, `case ${index} was built twice`);
  }

  assert.equal(keptFiles(at.folder).length, others.length + 1);

  // The control: the first inputs are still answered from the first build.
  assert.equal(build.ask(at, asked).bytes.at(-1), 1);

});

test('with no folder given the builds are kept under the installed packages of the workspace whose code built them', () => {

  const at = place();
  let runs = 0;

  const ask = (workspace: string): number => builtOnce({
    kind: 'configuration',
    inputs: DOCUMENT,
    workspace,
    packages: ['builder'],
    build: () => (runs += 1),
  });

  assert.deepEqual([ask(at.workspace), ask(at.workspace)], [1, 1]);

  const kept = join(at.workspace, 'node_modules', '.cache', 'freeharmony-sdk', 'builds');
  const hash = codeHash(['builder'], at.workspace);

  assert.deepEqual(keptFiles(kept).map((path) => path.split('/').slice(0, 2)), [['configuration', hash]]);

  // A second checkout with other code keeps its builds in a place of its own, and is not answered with the first's.
  const other = copyOf(at, { 'packages/builder/src/compose.ts': 'export const compose = 2;' });

  assert.deepEqual([ask(other.workspace), ask(other.workspace), ask(at.workspace)], [2, 2, 1]);

});

test('another kind of build with the same inputs is built for itself', () => {

  const at = place();
  let runs = 0;

  const ask = (kind: string): number => builtOnce({
    kind,
    inputs: DOCUMENT,
    packages: ['builder'],
    folder: at.folder,
    workspace: at.workspace,
    build: () => (runs += 1),
  });

  assert.deepEqual([ask('configuration'), ask('documents'), ask('configuration'), ask('documents')], [1, 2, 1, 2]);

});

test('a changed file of a package the build runs through runs the build, and a test, an installed or a compiled file, or another package\'s, does not', () => {

  const first = place();
  const build = counting();
  const inputs = { document: DOCUMENT, sources: SOURCES };
  build.ask(first, inputs);

  // The control: the same files in another folder are the same code.
  build.ask(copyOf(first), inputs);
  assert.equal(build.runs(), 1);

  // What is no code a build runs: a package's tests, what is installed, what is compiled, a package not named.
  const notCode: Readonly<Record<string, string>>[] = [
    { 'packages/builder/test/compose.test.ts': 'a test changed' },
    { 'packages/builder/test/added.test.ts': 'a test added' },
    { 'packages/builder/node_modules/installed/index.js': 'installed otherwise' },
    { 'packages/builder/dist/compose.js': 'compiled again' },
    { 'packages/builder/.scratch/try.ts': 'a throwaway script' },
    { 'packages/other/src/unrelated.ts': 'export const unrelated = 4;' },
  ];

  for (const changed of notCode) {
    build.ask(copyOf(first, changed), inputs);
    assert.equal(build.runs(), 1, JSON.stringify(changed));
  }

  // What is: one character of a source however deep, a file added, a font, the package's manifest, and what pins
  // every installed package. Each is asked in a folder of its own, since a change tidies the others' builds away.
  const code: Readonly<Record<string, string>>[] = [
    { 'packages/builder/src/compose.ts': 'export const compose = 2;' },
    { 'packages/builder/src/deep/draw.ts': 'export const draw = 3;' },
    { 'packages/builder/src/added.ts': '' },
    { 'packages/builder/fonts/face.ttf': 'not a font either' },
    { 'packages/builder/package.json': '{ "name": "builder", "version": "1.0.0" }' },
    { 'pnpm-lock.yaml': 'lockfileVersion: 10' },
    { 'package.json': '{ "name": "made-up", "type": "module" }' },
  ];
  const hashes = new Set([codeHash(['builder'], first.workspace)]);

  for (const changed of code) {
    const before = build.runs();
    const other = copyOf(first, changed);
    build.ask(other, inputs);
    assert.equal(build.runs(), before + 1, JSON.stringify(changed));
    hashes.add(codeHash(['builder'], other.workspace));
  }

  assert.equal(hashes.size, code.length + 1, 'each change is a hash of its own');

  // A file renamed is a change though no byte of any file is, nor the order they are read in: the hash is over
  // paths as well.
  const renamed = place({ 'packages/builder/src/composer.ts': FILES['packages/builder/src/compose.ts']! });
  rmSync(join(renamed.workspace, 'packages/builder/src/compose.ts'));
  assert.ok(!hashes.has(codeHash(['builder'], renamed.workspace)));

  // And naming a second package is other code than the first alone.
  assert.notEqual(codeHash(['builder', 'other'], first.workspace), codeHash(['builder'], first.workspace));
  assert.equal(codeHash(['other', 'builder'], first.workspace), codeHash(['builder', 'other'], first.workspace));

});

test('once the code has changed, what the earlier code built is removed when the first new build is kept', () => {

  const first = place();
  const build = counting();
  build.ask(first, { document: DOCUMENT, sources: SOURCES });
  build.ask(first, { document: DOCUMENT, sources: { ...SOURCES, record: true } });

  const earlier = keptFiles(first.folder);
  assert.equal(earlier.length, 2);

  const changed = copyOf(first, { 'packages/builder/src/compose.ts': 'export const compose = 2;' });
  build.ask(changed, { document: DOCUMENT, sources: SOURCES });

  const now = keptFiles(first.folder);
  assert.equal(now.length, 1);
  assert.ok(!earlier.includes(now[0]!));

  // Another kind's builds are not this kind's to remove.
  builtOnce({
    kind: 'documents',
    inputs: DOCUMENT,
    packages: ['builder'],
    folder: first.folder,
    workspace: first.workspace,
    build: () => 'documents',
  });
  assert.deepEqual(keptFiles(first.folder).map((path) => path.split('/')[0]), ['configuration', 'documents']);

});

test('a file that is not whole is never read: a partial file beside the kept ones, and a kept one cut short or changed, each run the build, which puts a whole file back', () => {

  const at = place();
  const build = counting();
  const inputs = { document: DOCUMENT, sources: SOURCES };
  const built = build.ask(at, inputs);
  const [kept] = keptFiles(at.folder);
  const path = join(at.folder, kept!);
  const whole = readFileSync(path);

  // A write another process has not finished, beside the kept file under a partial name: not an answer to anything.
  writeFileSync(join(dirname(path), '.99999-1.partial'), whole.subarray(0, 40));
  assert.deepStrictEqual(build.ask(at, inputs), built);
  assert.equal(build.runs(), 1);

  // The kept file itself cut short at each of several lengths, changed in one byte, and emptied.
  const flipped = Buffer.from(whole);
  flipped[flipped.length - 1]! ^= 1;
  const damaged = [
    whole.subarray(0, whole.length - 1),
    whole.subarray(0, 40),
    whole.subarray(0, 32),
    whole.subarray(0, 5),
    Buffer.alloc(0),
    flipped,
  ];

  for (const [index, bytes] of damaged.entries()) {
    writeFileSync(path, bytes);
    const again = build.ask(at, inputs);
    assert.equal(build.runs(), index + 2, `damage ${index} was read as an answer`);
    // Built again, so its last byte is the number of this run and the rest is what the build gives for the inputs.
    assert.deepStrictEqual(again.bytes.subarray(0, 32), built.bytes.subarray(0, 32));
    assert.equal(again.bytes.at(-1), index + 2);
    // The file is whole again, and answers.
    assert.equal(readFileSync(path).length, whole.length);
    assert.deepStrictEqual(build.ask(at, inputs), again);
    assert.equal(build.runs(), index + 2);
  }

  // The whole file is put in place by a rename and never written where a reader looks: a damaged file that may not
  // be written to is replaced all the same, which writing into it could not do.
  writeFileSync(path, whole.subarray(0, 40));
  chmodSync(path, 0o444);
  build.ask(at, inputs);
  assert.equal(readFileSync(path).length, whole.length);
  assert.equal(build.runs(), damaged.length + 2);
  build.ask(at, inputs);
  assert.equal(build.runs(), damaged.length + 2);

});

test('with the cache switched off every ask builds and nothing is read or written', () => {

  const at = place();
  const build = counting();
  const inputs = { document: DOCUMENT, sources: SOURCES };
  const before = process.env[NO_BUILD_CACHE];

  try {
    process.env[NO_BUILD_CACHE] = '1';
    assert.equal(build.ask(at, inputs).bytes.at(-1), 1);
    assert.equal(build.ask(at, inputs).bytes.at(-1), 2);
    assert.deepEqual(keptFiles(at.folder), []);

    // Switched on, the build is kept; switched off again, the kept build is not read.
    delete process.env[NO_BUILD_CACHE];
    assert.equal(build.ask(at, inputs).bytes.at(-1), 3);
    assert.equal(build.ask(at, inputs).bytes.at(-1), 3);
    process.env[NO_BUILD_CACHE] = '1';
    assert.equal(build.ask(at, inputs).bytes.at(-1), 4);
    assert.equal(keptFiles(at.folder).length, 1);
  } finally {
    if (before === undefined) delete process.env[NO_BUILD_CACHE];
    else process.env[NO_BUILD_CACHE] = before;
  }

  // Any other value leaves it on.
  assert.equal(build.ask(at, inputs).bytes.at(-1), 3);

});

test('inputs that are no plain data are refused naming where, and a result that would not read back as built is refused and not kept', () => {

  const at = place();
  let runs = 0;

  const ask = (inputs: unknown, result: unknown = 'built'): unknown => builtOnce({
    kind: 'configuration',
    inputs,
    packages: ['builder'],
    folder: at.folder,
    workspace: at.workspace,
    build: () => {
      runs += 1;
      return result;
    },
  });

  class Catalogue {

    readonly devices = 3;

  }

  // A source of devices, a function, a date, a number that is none: nothing of these can be compared, so no build
  // that takes one is kept, and none is run.
  assert.throws(() => ask({ sources: { archive: new Catalogue() } }), /inputs\.sources\.archive is no plain data/);
  assert.throws(() => ask({ document: { devices: [{}, { find: () => 1 }] } }), /inputs\.document\.devices\[1\]\.find is no plain data/);
  assert.throws(() => ask({ at: new Date(0) }), /inputs\.at is no plain data/);
  assert.throws(() => ask({ bytes: new Uint8Array(2) }), /inputs\.bytes is no plain data/);
  assert.throws(() => ask({ delay: Number.NaN }), /inputs\.delay is NaN/);
  assert.equal(runs, 0);

  // A result holding an object of a class would come back from the folder as a plain object: refused as it is built.
  assert.throws(() => ask('a class', { catalogue: new Catalogue() }), /does not read back as it was built/);
  assert.equal(runs, 1);
  assert.deepEqual(keptFiles(at.folder), []);

  // And a build that throws is thrown as it threw, and asked again it is run again.
  const refusing = (): never => builtOnce({
    kind: 'configuration',
    inputs: 'refused',
    packages: ['builder'],
    folder: at.folder,
    workspace: at.workspace,
    build: () => {
      runs += 1;
      throw new RangeError('the document is refused');
    },
  });

  assert.throws(refusing, new RangeError('the document is refused'));
  assert.throws(refusing, new RangeError('the document is refused'));
  assert.equal(runs, 3);
  assert.deepEqual(keptFiles(at.folder), []);

  // The control: plain data of every kind is taken, and answered the second time.
  const plain = { text: 'a', count: 1.5, on: true, none: null, absent: undefined, list: [1, [2]], inner: Object.create(null) as object };
  assert.equal(ask(plain), 'built');
  assert.equal(ask(plain), 'built');
  assert.equal(runs, 4);

});

test('a kind that could not name a folder, and a build naming no package, are refused before anything is built', () => {

  const at = place();

  const ask = (kind: string, packages: readonly string[]): unknown => builtOnce({
    kind,
    inputs: 1,
    packages,
    folder: at.folder,
    workspace: at.workspace,
    build: () => assert.fail('built'),
  });

  assert.throws(() => ask('../elsewhere', ['builder']), /cannot/);
  assert.throws(() => ask('', ['builder']), /cannot/);
  assert.throws(() => ask('configuration', []), /none is named/);
  // A package that is not there has no code to hash, which is said as the disk says it.
  assert.throws(() => ask('configuration', ['absent']), /ENOENT/);

});

test('several processes building the same thing at the same moment each get the whole result, and leave one whole file', async () => {

  const at = place();
  const child = fileURLToPath(new URL('./build-cache-child.ts', import.meta.url));
  const run = promisify(execFile);

  // Each child builds four megabytes for the same inputs, which takes long enough that their writes overlap, and
  // prints the digest of what it was answered and whether it built.
  const asked = await Promise.all(Array.from({ length: 4 }, () => run(
    process.execPath,
    [child, at.workspace, at.folder],
    { env: process.env },
  )));

  const answers = asked.map((one) => JSON.parse(one.stdout) as { digest: string; built: boolean });

  assert.equal(new Set(answers.map((one) => one.digest)).size, 1, 'every process was answered the same bytes');
  assert.ok(answers.some((one) => one.built), 'at least one of them built');

  // What they left is one file and no partial one, and a process asking afterwards is answered from it.
  assert.equal(keptFiles(at.folder).length, 1);

  const after = await run(
    process.execPath,
    [child, at.workspace, at.folder],
    { env: process.env },
  );

  assert.deepEqual(JSON.parse(after.stdout), { digest: answers[0]!.digest, built: false });

});
