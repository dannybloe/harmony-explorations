/**
 * The sample of the infrared catalogue, `src/devicecatalog.ts`, and its entry in the check before a whole run: a cache
 * filled from GitHub a file at a time, each file checked against the list, complete only once every file is in, and a
 * checkout given used in its place when it is at the sample's release.
 *
 * Shown on a made up catalogue of three files with its own list and a pretend GitHub, so no test reaches the network
 * and none holds a file of the real catalogue, which is Logitech's data.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  checkoutAtSampleRelease,
  completeSample,
  DEVICE_CATALOG_BASE,
  DEVICE_CATALOG_RELEASE,
  deviceCatalogUrl,
  fillSample,
  sampleListDigest,
  SAMPLE_NOTE,
  type SampleNote,
} from '../src/devicecatalog.ts';
import { sha256Hex } from '../src/firmwarearchive.ts';
import { ensureInputs } from '../src/inputs.ts';
import { formatSampleList } from '../src/irarchivesample.ts';

/** The made up catalogue: each file's path in the archive's layout and its bytes. */
const FILES: Readonly<Record<string, string>> = {
  'manifest.json': '{"generated":"a made up release"}',
  'index.json': '[]',
  'protocols/Made Up.json': '{}',
};

const encoded = (text: string): Uint8Array => new TextEncoder().encode(text);

/** A folder with the made up catalogue's list in it, handed to `body` and removed afterwards. */
function withList(body: (folder: string, list: string) => Promise<void>): () => Promise<void> {

  return async () => {

    const folder = mkdtempSync(join(tmpdir(), 'device-catalog-'));
    const list = join(folder, 'sample.sha256');

    const entries = Object.entries(FILES).map(([path, text]) => ({
      path,
      sha256: sha256Hex(encoded(text)),
    }));

    writeFileSync(list, formatSampleList(entries));

    try {
      await body(folder, list);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }

  };

}

/** A pretend GitHub serving the made up catalogue by URL, with the addresses it was asked for. */
function pretend(serve: (path: string) => string | undefined = (path) => FILES[path]): {
  fetcher: (url: string) => Promise<Uint8Array>;
  asked: string[];
} {

  const asked: string[] = [];
  const prefix = `${DEVICE_CATALOG_BASE}/${DEVICE_CATALOG_RELEASE}/`;

  const fetcher = async (url: string): Promise<Uint8Array> => {

    asked.push(url);

    // The commits of the release, for the note's names.
    if (!url.startsWith(prefix)) return encoded('[{"commit":{"author":{"name":"A Publisher","email":"a@example.org"}}}]');

    const text = serve(url.slice(prefix.length).split('/').map(decodeURIComponent).join('/'));

    if (text === undefined) throw new Error('GitHub answered 404');

    return encoded(text);

  };

  return { fetcher, asked };

}

test('a file is asked for at the release\'s tag by its path, each part escaped', () => {
  assert.equal(
    deviceCatalogUrl('protocols/NEC 32 Bit.json'),
    `${DEVICE_CATALOG_BASE}/${DEVICE_CATALOG_RELEASE}/protocols/NEC%2032%20Bit.json`,
  );
});

test('an empty cache is filled from GitHub, checked, and becomes a sample once the note is written', withList(async (folder, list) => {

  const cache = join(folder, 'cache');
  const { fetcher, asked } = pretend();

  assert.equal(completeSample(cache, list), undefined);

  const outcome = await fillSample({
    fetcher,
    cache,
    list,
  });

  assert.deepEqual(outcome, {
    there: 0,
    written: 3,
    problems: [],
  });

  for (const [path, text] of Object.entries(FILES)) assert.equal(readFileSync(join(cache, path), 'utf8'), text);

  assert.equal(completeSample(cache, list), cache);

  const note = JSON.parse(readFileSync(join(cache, SAMPLE_NOTE), 'utf8')) as SampleNote;

  assert.equal(note.release, 'a made up release');
  assert.equal(note.files, 3);
  assert.equal(note.list, sampleListDigest(list));
  assert.ok(note.people.includes('A Publisher'), 'the release\'s authors, for the reference guard');

  // A full cache is not fetched into again: only the request for the names, never a file.
  const again = pretend();
  const second = await fillSample({
    fetcher: again.fetcher,
    cache,
    list,
  });

  assert.equal(second.there, 3);
  assert.deepEqual(again.asked.filter((url) => url.includes(`/${DEVICE_CATALOG_RELEASE}/`)), []);
  // The three files and the one request for the release's authors.
  assert.equal(asked.length, 4);

}));

test('a file whose bytes are not the listed ones is refused and never written, and the cache is no sample', withList(async (folder, list) => {

  const cache = join(folder, 'cache');

  const outcome = await fillSample({
    fetcher: pretend((path) => (path === 'index.json' ? '[1]' : FILES[path])).fetcher,
    cache,
    list,
  });

  assert.deepEqual(outcome.problems, ['index.json: its SHA-256 is not the listed one; its SHA-256 is not the listed one']);
  assert.equal(existsSync(join(cache, 'index.json')), false);
  assert.equal(existsSync(join(cache, SAMPLE_NOTE)), false);
  assert.equal(completeSample(cache, list), undefined);

}));

test('a list that changed after the sample was taken makes the cache no sample until it is filled again', withList(async (folder, list) => {

  const cache = join(folder, 'cache');

  await fillSample({
    fetcher: pretend().fetcher,
    cache,
    list,
  });

  assert.equal(completeSample(cache, list), cache);

  writeFileSync(list, `${readFileSync(list, 'utf8')}${'c'.repeat(64)}  protocols/Another.json\n`);

  assert.equal(completeSample(cache, list), undefined);

}));

test('a checkout is read in place of the cache only at the sample\'s release, by its manifest', withList(async (folder, list) => {

  const checkout = join(folder, 'checkout');

  mkdirSync(checkout);
  writeFileSync(join(checkout, 'manifest.json'), FILES['manifest.json']!);

  assert.equal(checkoutAtSampleRelease(checkout, list), checkout);

  writeFileSync(join(checkout, 'manifest.json'), '{"generated":"another release"}');

  assert.equal(checkoutAtSampleRelease(checkout, list), undefined);

}));

test('the check before a run uses a checkout given as it is, and fetches nothing', withList(async (folder, list) => {

  const { fetcher, asked } = pretend();

  const reasons = await ensureInputs({
    fetcher: async () => {
      throw new Error('the firmware is not asked for here');
    },
    catalogueFetcher: fetcher,
    env: { FIRMWARE_PATH: folder, DEVICE_CATALOG_PATH: folder },
    sampleList: list,
  });

  assert.deepEqual(reasons, []);
  assert.deepEqual(asked, []);

}));

test('a DEVICE_CATALOG_PATH that names no folder stops the run', withList(async (folder, list) => {

  const reasons = await ensureInputs({
    fetcher: pretend().fetcher,
    env: { FIRMWARE_PATH: folder, DEVICE_CATALOG_PATH: join(folder, 'nothing-here') },
    sampleList: list,
  });

  assert.equal(reasons.length, 1);
  assert.match(reasons[0]!, /DEVICE_CATALOG_PATH is .*nothing-here, which is not a folder/);

}));

test('with no checkout given, the cache is filled from GitHub and the run goes on', withList(async (folder, list) => {

  const cache = join(folder, 'cache');

  const reasons = await ensureInputs({
    fetcher: pretend().fetcher,
    env: { FIRMWARE_PATH: folder, DEVICE_CATALOG_CACHE_PATH: cache },
    sampleList: list,
  });

  assert.deepEqual(reasons, []);
  assert.equal(completeSample(cache, list), cache);

}));

test('a fetch that fails stops the run with a plain error naming DEVICE_CATALOG_PATH', withList(async (folder, list) => {

  const reasons = await ensureInputs({
    fetcher: async () => {
      throw new Error('getaddrinfo ENOTFOUND raw.githubusercontent.com');
    },
    env: { FIRMWARE_PATH: folder, DEVICE_CATALOG_CACHE_PATH: join(folder, 'cache') },
    sampleList: list,
  });

  assert.equal(reasons.length, 1);
  assert.match(reasons[0]!, /could not be fetched from GitHub/);
  assert.match(reasons[0]!, /ENOTFOUND/);
  assert.match(reasons[0]!, /DEVICE_CATALOG_PATH=<checkout of the infrared catalogue> make all/);

}));
