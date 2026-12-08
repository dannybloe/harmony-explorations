/**
 * **The supported firmware fetched from archive.org**, `fetchSupportedFirmware`, with a pretend `fetch` serving the
 * lab's own firmware files, so no test reaches the network. What it has to hold, each a test below:
 *
 * * the address follows from the list alone, `firmwareAddress` of the file's name;
 * * nothing goes out without `download`, and the cache is looked in first, a download kept in it;
 * * every file is held to the list's fingerprint, from archive.org and from the cache alike: another version of the
 *   model refused, a cached file that is not it passed over and fetched again;
 * * a model with no supported firmware and an answer that is not the file are refused.
 *
 * That the items on archive.org are these files byte for byte was checked by downloading each, by hand and not here.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { LAB, skipWithoutLab } from '@freeharmony-sdk/lab';

import {
  FirmwareFetchError,
  fetchSupportedFirmware,
  firmwareAddress,
  type FirmwareCache,
} from '../../src/index.ts';

const LAB_ONLY = skipWithoutLab();

/** A firmware file of the lab's, by its name less `.zip`. */
const labFile = (name: string): Uint8Array => new Uint8Array(
  readFileSync(join(LAB!, 'firmware', 'files', `${name}.zip`)),
);

/** A pretend archive.org serving `files` by address, and the addresses asked for. */
function pretendArchive(files: Readonly<Record<string, Uint8Array>>): {
  fetch: typeof fetch;
  asked: string[];
} {

  const asked: string[] = [];

  const send = async (input: string | URL | Request): Promise<Response> => {

    const address = String(input);
    asked.push(address);

    const name = Object.keys(files).find((one) => firmwareAddress(one) === address);

    return name === undefined
      ? new Response('not found', { status: 404 })
      : new Response(files[name]!.slice(), { status: 200 });

  };

  return {
    fetch: send as typeof fetch,
    asked,
  };

}

/** A cache in memory. */
function memoryCache(held: Record<string, Uint8Array> = {}): FirmwareCache & { held: Record<string, Uint8Array> } {
  return {
    held,
    read: async (name) => held[name],
    write: async (name, file) => {
      held[name] = file;
    },
  };
}

describe('the supported firmware fetched from archive.org', () => {

  it('is at the address its file name gives', () => {
    assert.equal(
      firmwareAddress('harmony-700-2.8-ae341df2'),
      'https://archive.org/download/harmony-700-2.8-ae341df2/harmony-700-2.8-ae341df2.zip',
    );
  });

  it('downloads the Harmony 700\'s 2.8, checks it and keeps it in the cache', LAB_ONLY, async () => {

    const name = 'harmony-700-2.8-ae341df2';
    const archive = pretendArchive({ [name]: labFile(name) });
    const cache = memoryCache();

    const found = await fetchSupportedFirmware('Harmony 700', {
      cache,
      download: true,
      fetch: archive.fetch,
    });

    assert.equal(found?.from, 'archive.org');
    assert.equal(found?.name, name);
    assert.equal(found?.firmware.facts.version, '2.8');
    assert.deepEqual(archive.asked, [firmwareAddress(name)]);
    assert.ok(cache.held[name] !== undefined);

    // Asked again, the cache answers and nothing goes out.
    const again = await fetchSupportedFirmware('Harmony 700', {
      cache,
      download: true,
      fetch: archive.fetch,
    });

    assert.equal(again?.from, 'cache');
    assert.equal(archive.asked.length, 1);

  });

  it('sends nothing without download, and finds nothing the cache does not hold', async () => {

    const archive = pretendArchive({});

    const found = await fetchSupportedFirmware('Harmony 650', {
      cache: memoryCache(),
      fetch: archive.fetch,
    });

    assert.equal(found, undefined);
    assert.deepEqual(archive.asked, []);

  });

  it('refuses a file at the address whose image is not the one the list names', LAB_ONLY, async () => {

    // The 650's 0.2 served where its supported 0.4 should be.
    const archive = pretendArchive({ 'harmony-650-0.4-591df4b1': labFile('harmony-650-0.2-2f898126') });
    const cache = memoryCache();

    await assert.rejects(
      fetchSupportedFirmware('Harmony 650', {
        cache,
        download: true,
        fetch: archive.fetch,
      }),
      (error: unknown) => error instanceof FirmwareFetchError
        && /harmony-650-0\.4-591df4b1 from archive\.org is not the firmware the libraries support: its image's fingerprint is 2f898126/.test(error.message),
    );
    assert.deepEqual(cache.held, {});

  });

  it('passes over a cached file that is not the firmware and fetches it again', LAB_ONLY, async () => {

    const name = 'harmony-600-0.2-8cf8422a';
    const archive = pretendArchive({ [name]: labFile(name) });
    const cache = memoryCache({ [name]: new TextEncoder().encode('not a zip') });

    const found = await fetchSupportedFirmware('Harmony 600', {
      cache,
      download: true,
      fetch: archive.fetch,
    });

    assert.equal(found?.from, 'archive.org');
    assert.equal(archive.asked.length, 1);
    assert.deepEqual(cache.held[name], labFile(name));

  });

  it('refuses a model with no supported firmware, and an answer that is not the file', async () => {

    await assert.rejects(
      fetchSupportedFirmware('Harmony 525', { download: true }),
      /the libraries support no firmware on the Harmony 525/,
    );

    await assert.rejects(
      fetchSupportedFirmware('Harmony One', {
        download: true,
        fetch: pretendArchive({}).fetch,
      }),
      /harmony-one-3\.4-812350ea could not be fetched: archive\.org answered 404/,
    );

  });

});
