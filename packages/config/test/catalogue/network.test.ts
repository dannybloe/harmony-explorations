/**
 * **The device archive over the network, a device at a time**, `networkArchiveSource`, requirement R81: it finds and
 * fetches what the archive on disk finds and fetches, asks for the archive's small files only, each by a URL that
 * names one release, and keeps each in the cache it is given so a file is fetched once.
 *
 * **No network is reached by this file.** The source is handed its way to fetch, and here that is a function that
 * serves the lab's sample of the archive by the URL's path, decision 42, and counts what it was asked for. The sample
 * holds no index of the protocol definitions, so the function makes one from the definitions' own files, in the two
 * fields the source reads of the archive's, a definition's name and its file; and it holds a few manufacturers'
 * folders, so one it does not hold is served as a manufacturer with no model.
 *
 * **What is claimed.**
 *
 * * A search and a fetch answer exactly as the archive on disk answers them over the same files, the fetch naming the
 *   release it read besides, which a folder does not state. **The control** is the disk's source, built apart, and a
 *   query it answers with nothing.
 * * What a search asks for: the manifest, the top index, the model indexes of the manufacturers that fit and the
 *   records of the results, and no codeset; a fetch asks for the device's record, its codeset, the index of
 *   definitions and the definitions its codes name, two of 684.
 * * Every URL names the release, the newest the publisher lists unless one is given, decision 50, and the cache's keys
 *   carry it; a second source over the same cache fetches nothing, with no network at all. The list of releases is
 *   given newest first, kept for when the network is away, and names no tag that is not a release.
 * * A search by the model alone, no manufacturer named, is not built here and says why, asking for no file at all; the
 *   archive on disk answers the same query in the same search.
 * * A file that does not come fails the search for this source in the fetch's own words, and nothing is kept for it;
 *   what is no JSON is refused and not kept; a release of another layout is refused before any index is asked for.
 *
 * **What is not claimed.** That the publisher's server answers: one search and one fetch were run against it by hand
 * when this was written, and nothing in the suite reaches it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { IR_ARCHIVE_SAMPLE, skipWithoutIrArchiveSample } from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';

import {
  ARCHIVE_RELEASE, ArchiveError, archiveReleases, fetchDevice, findDevices, networkArchiveSource, type DeviceCache,
} from '../../src/index.ts';
import { archiveSourceAt, folderCache } from '../../src/node.ts';
import { ARCHIVE_SCHEMA_VERSION } from '../../src/catalogue/archive.ts';
import { ARCHIVE_NETWORK_BASE, ARCHIVE_RELEASES_URL, archiveUrl, BY_MODEL_ALONE } from '../../src/catalogue/network.ts';
import { NOTHING_TYPED } from '../../src/catalogue/search.ts';

/** A cache in memory, with what it holds in view. */
function memoryCache(): DeviceCache & { readonly held: Map<string, Uint8Array> } {
  const held = new Map<string, Uint8Array>();
  return {
    held,
    get: async (key) => held.get(key),
    set: async (key, value) => { held.set(key, value); },
  };
}

/**
 * A fetch that serves the lab's sample by a URL's path under a release, and lists every path it was asked for. A path
 * the sample does not hold is refused as a server refuses one.
 */
function sampleFetch(release = ARCHIVE_RELEASE) {
  const asked: string[] = [];
  const prefix = `${ARCHIVE_NETWORK_BASE}/${release}/`;
  const fetch = async (url: string): Promise<Uint8Array> => {
    // The publisher's list of tags: this release the newest, an earlier one, and a tag that is no release.
    if (url === ARCHIVE_RELEASES_URL) {
      asked.push('the list of releases');
      return new TextEncoder().encode(JSON.stringify([{ name: 'raw-2026-09-02' }, { name: '20260829' }, { name: release }]));
    }
    assert.ok(url.startsWith(prefix), `${url} names another release or another place`);
    const path = decodeURIComponent(url.slice(prefix.length));
    asked.push(path);
    if (path === 'protocols/index.json') {
      const rows = readdirSync(join(IR_ARCHIVE_SAMPLE!, 'protocols'))
        .filter((file) => file.endsWith('.json'))
        .map((file) => ({ f: file, n: (JSON.parse(readFileSync(join(IR_ARCHIVE_SAMPLE!, 'protocols', file), 'utf8')) as { name: string }).name }));
      return new TextEncoder().encode(JSON.stringify(rows));
    }
    const file = join(IR_ARCHIVE_SAMPLE!, path);
    // The sample holds the top index whole and a few manufacturers' folders. A manufacturer it names and does not
    // hold is served as one with no model, which is how the archive on disk reads the same sample.
    if (!existsSync(file) && /^devices\/[^/]+\/index\.json$/.test(path)) return new TextEncoder().encode('[]');
    if (!existsSync(file)) throw new Error(`404 for ${path}`);
    return readFileSync(file);
  };
  return { asked, fetch };
}

const TELEVISION = { manufacturer: 'Sony', model: 'KDL-32W705B' };

test('a file\'s URL names the release and escapes each part of the path', () => {
  assert.equal(archiveUrl('20261110', 'devices/Sony/KDL-32W705B.json'), `${ARCHIVE_NETWORK_BASE}/20261110/devices/Sony/KDL-32W705B.json`);
  assert.equal(archiveUrl('a b', 'devices/B&O/x y.json'), `${ARCHIVE_NETWORK_BASE}/a%20b/devices/B%26O/x%20y.json`);
});

test('the archive over the network finds what the archive on disk finds, and asks for indexes and the results\' records alone',
  skipWithoutIrArchiveSample(), async () => {
    const disk = archiveSourceAt(IR_ARCHIVE_SAMPLE!);
    const { asked, fetch } = sampleFetch();
    const network = networkArchiveSource({ fetch, cache: memoryCache() });
    assert.equal(network.name, 'archive');
    // Each query's results are devices whose records the sample holds, since over the network every result's record
    // is fetched for its kind, where the archive on disk gives a result of a partial checkout no kind.
    for (const query of [
      { ...TELEVISION, limit: 1 }, { manufacturer: 'Sonny', model: 'kld 32w705b', limit: 1 },
      { ...TELEVISION, type: 'Television', limit: 1 }, { manufacturer: 'Sony', model: 'BDP-S6500', limit: 1 },
      { manufacturer: 'Zzyzzxqq', model: 'KDL-32W705B' },
    ]) {
      assert.deepEqual(await network.find(query), await disk.find(query), JSON.stringify(query));
    }
    // The control on the comparison: the first query has a result, the television, and the last has none on both.
    assert.deepEqual((await network.find({ ...TELEVISION, limit: 1 })).map((one) => [one.entry, one.type]), [['Sony/KDL-32W705B', 'Television']]);
    // No release was given, so the list of releases is asked first, once, and its newest read.
    assert.deepEqual(asked.slice(0, 3), ['the list of releases', 'manifest.json', 'index.json']);
    assert.equal(await network.release(), ARCHIVE_RELEASE);
    assert.ok(asked.every((path) => !path.startsWith('codesets/') && !path.startsWith('protocols/')), 'a search reads no codeset and no definition');
    assert.equal(new Set(asked).size, asked.length, 'no file is fetched twice');
    proves(81, 'every');
  });

test('a search by the model alone is not built over the network and fetches nothing, while the archive on disk answers it',
  skipWithoutIrArchiveSample(), async () => {

    const { asked, fetch } = sampleFetch();
    const network = networkArchiveSource({ fetch, cache: memoryCache() });
    const disk = archiveSourceAt(IR_ARCHIVE_SAMPLE!);
    const query = { model: 'KDL-32W705B', limit: 1 };

    await assert.rejects(() => network.find(query), (error: unknown) => error instanceof ArchiveError
      && error.message === BY_MODEL_ALONE);
    await assert.rejects(() => network.find({ model: ' ' }), (error: unknown) => error instanceof ArchiveError
      && error.message === NOTHING_TYPED);

    // Not one file was asked for, not even the list of releases: the refusal costs nothing.
    assert.deepEqual(asked, []);

    // Both handed to one search: the folder's answer stands and the network's is named as not built.
    const both = await findDevices([network, disk], query);

    assert.deepEqual(both.found.map((one) => one.entry), ['Sony/KDL-32W705B']);
    assert.deepEqual(both.failed, [{ source: 'archive', message: BY_MODEL_ALONE }]);

  });

test('what it fetches is what the archive on disk fetches: the record, the codeset, and the two definitions the codes name',
  skipWithoutIrArchiveSample(), async () => {
    const disk = [archiveSourceAt(IR_ARCHIVE_SAMPLE!)];
    const { asked, fetch } = sampleFetch();
    const network = [networkArchiveSource({ fetch, cache: memoryCache() })];
    const { found } = await findDevices(network, { ...TELEVISION, limit: 1 });
    asked.length = 0;
    const fetched = await fetchDevice(network, found[0]!);
    // The same device, and the network's names the release it read, which a folder does not state, decision 58.
    const { release, ...device } = fetched;
    assert.equal(release, ARCHIVE_RELEASE);
    assert.deepEqual(device, await fetchDevice(disk, found[0]!));
    assert.deepEqual([fetched.definition.commands.length, fetched.protocols.map((one) => one['name'])], [73, ['Sony 12 Bit', 'Sony 15 Bit']]);
    // The record came with the search; the fetch adds the codeset, the index of definitions and two definitions.
    assert.deepEqual(asked.map((path) => path.split('/')[0]), ['codesets', 'protocols', 'protocols', 'protocols']);
    await assert.rejects(() => fetchDevice(network, found[0]!, { version: '2' }), /the archive offers no versions of Sony\/KDL-32W705B/);
  });

test('a second source over the same cache fetches nothing, and another release is another set of URLs and keys',
  skipWithoutIrArchiveSample(), async () => {
    const cache = memoryCache();
    const first = sampleFetch();
    const one = [networkArchiveSource({ fetch: first.fetch, cache })];
    const { found } = await findDevices(one, { ...TELEVISION, limit: 1 });
    const fetched = await fetchDevice(one, found[0]!);
    assert.ok(first.asked.length > 0);
    const files = first.asked.filter((path) => path !== 'the list of releases');
    assert.deepEqual([...cache.held.keys()].sort(), ['releases.json', ...files.map((path) => `${ARCHIVE_RELEASE}/${path}`)].sort());

    // With no network at all: the newest release of the list the cache kept, and every file out of the cache.
    const refuses = async (): Promise<never> => { throw new Error('the network was asked'); };
    const again = [networkArchiveSource({ fetch: refuses, cache })];
    assert.deepEqual((await findDevices(again, { ...TELEVISION, limit: 1 })), { found, failed: [] });
    assert.deepEqual(await fetchDevice(again, found[0]!), fetched);

    // Another release, given: nothing of the first is used, every URL names the other tag, `sampleFetch` asserting
    // it, and the list of releases is not asked for.
    const other = sampleFetch('20270101');
    const later = [networkArchiveSource({ fetch: other.fetch, cache, release: '20270101' })];
    assert.deepEqual((await findDevices(later, { ...TELEVISION, limit: 1 })).found, found);
    assert.ok(other.asked.includes('index.json') && !other.asked.includes('the list of releases'));
  });

test('a file that does not come fails this source in the fetch\'s words and is not kept; the next search asks again',
  skipWithoutIrArchiveSample(), async () => {
    const cache = memoryCache();
    const good = sampleFetch();
    let away = true;
    const fetch = async (url: string): Promise<Uint8Array> => {
      if (away) throw new Error('no connection');
      return good.fetch(url);
    };
    const sources = [networkArchiveSource({ fetch, cache })];
    assert.deepEqual(await findDevices(sources, TELEVISION), { found: [], failed: [{ source: 'archive', message: 'no connection' }] });
    assert.equal(cache.held.size, 0);
    away = false;
    assert.equal((await findDevices(sources, { ...TELEVISION, limit: 1 })).found[0]!.entry, 'Sony/KDL-32W705B');
  });

test('what is no JSON is refused and not kept, and a release of another layout is refused before any index is asked for', async () => {
  const cache = memoryCache();
  const page = networkArchiveSource({ fetch: async () => new TextEncoder().encode('<html>not found</html>'), cache, release: ARCHIVE_RELEASE });
  await assert.rejects(() => page.find(TELEVISION), (error) => error instanceof ArchiveError && /manifest\.json of the archive is not a file of it/.test(error.message));
  assert.equal(cache.held.size, 0);

  const asked: string[] = [];
  const other = networkArchiveSource({
    cache: memoryCache(),
    release: ARCHIVE_RELEASE,
    fetch: async (url) => {
      asked.push(url);
      return new TextEncoder().encode(JSON.stringify({ schemaVersion: 99 }));
    },
  });
  await assert.rejects(() => other.find(TELEVISION), /release 20261110 of the archive is not read: archive schema version 99.*an earlier release is/);
  await assert.rejects(() => other.fetch({ source: 'archive', entry: 'Sony/KDL-32W705B', manufacturer: 'Sony', model: 'KDL-32W705B', match: 1 }), /release 20261110 of the archive is not read: archive schema version 99.*an earlier release is/);
  assert.deepEqual(asked, [archiveUrl(ARCHIVE_RELEASE, 'manifest.json')]);
  // And a query naming no manufacturer is not built and asks for nothing more.
  await assert.rejects(() => other.find({ model: 'KDL-32W705B' }), /by the model alone is not built/);
  assert.equal(asked.length, 1);
});

test('a kind asked for is held by each result\'s own record, over an archive made up here', async () => {
  const files: Record<string, unknown> = {
    'manifest.json': { schemaVersion: ARCHIVE_SCHEMA_VERSION },
    'index.json': [{ c: 2, n: 'Acme', s: 'Acme' }],
    'devices/Acme/index.json': [{ f: 'X-1.json', id: 1, m: 'X-1' }, { f: 'X-2.json', id: 2, m: 'X-2' }],
    'devices/Acme/X-1.json': { manufacturer: 'Acme', model: 'X-1', deviceType: 4, globalDeviceId: 1 },
    'devices/Acme/X-2.json': { manufacturer: 'Acme', model: 'X-2', deviceType: 5, globalDeviceId: 2 },
  };
  const fetch = async (url: string): Promise<Uint8Array> => {
    const path = url.slice(`${ARCHIVE_NETWORK_BASE}/${ARCHIVE_RELEASE}/`.length);
    if (!Object.hasOwn(files, path)) throw new Error(`404 for ${path}`);
    return new TextEncoder().encode(JSON.stringify(files[path]));
  };
  const source = networkArchiveSource({ fetch, cache: memoryCache(), release: ARCHIVE_RELEASE });
  const kinds = async (type?: string): Promise<unknown> => (await source.find({ manufacturer: 'Acme', model: 'X', ...(type === undefined ? {} : { type }) }))
    .map((one) => [one.entry, one.type]);
  assert.deepEqual(await kinds(), [['Acme/X-1', 'DVD'], ['Acme/X-2', 'StereoReceiver']]);
  assert.deepEqual(await kinds('StereoReceiver'), [['Acme/X-2', 'StereoReceiver']]);
  assert.deepEqual(await kinds('Television'), []);
});

test('the releases the publisher lists are given newest first, kept for when the network is away, and no other tag is one', async () => {
  const cache = memoryCache();
  const tags = [{ name: 'raw-2026-09-02' }, { name: '20260829' }, { name: '20261110' }, { name: 'v2' }];
  let away = false;
  const fetch = async (url: string): Promise<Uint8Array> => {
    assert.equal(url, ARCHIVE_RELEASES_URL);
    if (away) throw new Error('no connection');
    return new TextEncoder().encode(JSON.stringify(tags));
  };
  // With nothing kept and no network, the fetch's own refusal.
  away = true;
  await assert.rejects(() => archiveReleases({ fetch, cache }), /no connection/);
  away = false;
  assert.deepEqual(await archiveReleases({ fetch, cache }), ['20261110', '20260829']);
  away = true;
  assert.deepEqual(await archiveReleases({ fetch, cache }), ['20261110', '20260829']);
  // A source given no release reads the newest of the list, and one given a release reads that one unasked.
  assert.equal(await networkArchiveSource({ fetch, cache }).release(), '20261110');
  assert.equal(await networkArchiveSource({ fetch: async () => { throw new Error('asked'); }, cache: memoryCache(), release: '20260829' }).release(), '20260829');
  // A list naming no release is refused, and so is what is no list.
  const none = async (): Promise<Uint8Array> => new TextEncoder().encode(JSON.stringify([{ name: 'v2' }]));
  await assert.rejects(() => archiveReleases({ fetch: none, cache: memoryCache() }), /lists no release/);
  const page = async (): Promise<Uint8Array> => new TextEncoder().encode('{"message":"rate limit"}');
  await assert.rejects(() => archiveReleases({ fetch: page, cache: memoryCache() }), /is no list/);
});

test('a folder on disk as the cache: what is kept is read back by another cache over the folder, and a key that would leave the folder is refused', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'folder-cache-'));
  try {
    const cache = folderCache(join(folder, 'not', 'made', 'yet'));
    assert.equal(await cache.get('20261110/index.json'), undefined);
    const bytes = new TextEncoder().encode('[1,2,3]');
    await cache.set('20261110/devices/B&O/x y.json', bytes);
    await cache.set('releases.json', bytes);
    // Another cache over the same folder, as the application started again.
    const again = folderCache(join(folder, 'not', 'made', 'yet'));
    assert.deepEqual(await again.get('20261110/devices/B&O/x y.json'), bytes);
    assert.deepEqual(await again.get('releases.json'), bytes);
    // Kept whole under its own name, with no part written file left beside it.
    assert.deepEqual(readdirSync(join(folder, 'not', 'made', 'yet')).sort(), ['20261110', 'releases.json']);
    // A name out of somebody else's index never chooses where this writes or reads.
    for (const key of ['../outside.json', '20261110/../../outside.json', '/etc/hosts', '20261110//x.json', '20261110/a\\..\\b', '.']) {
      await assert.rejects(() => cache.set(key, bytes), ArchiveError, key);
      await assert.rejects(() => cache.get(key), ArchiveError, key);
    }
    assert.ok(!existsSync(join(folder, 'outside.json')) && !existsSync(join(folder, 'not', 'outside.json')));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a network source over a folder cache fetches each file once across two sources', skipWithoutIrArchiveSample(), async () => {
  const folder = mkdtempSync(join(tmpdir(), 'folder-cache-'));
  try {
    const first = sampleFetch();
    const one = [networkArchiveSource({ fetch: first.fetch, cache: folderCache(folder) })];
    const { found } = await findDevices(one, { ...TELEVISION, limit: 1 });
    const fetched = await fetchDevice(one, found[0]!);
    const refuses = async (): Promise<never> => { throw new Error('the network was asked'); };
    const again = [networkArchiveSource({ fetch: refuses, cache: folderCache(folder) })];
    assert.deepEqual(await findDevices(again, { ...TELEVISION, limit: 1 }), { found, failed: [] });
    assert.deepEqual(await fetchDevice(again, found[0]!), fetched);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
