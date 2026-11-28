/**
 * **Logitech's service as a source of devices**, `logitechServiceSource` on `@freeharmony-sdk/remote/logitech`,
 * requirement R82: found beside the other sources, fetched as a document carries a device, and put on the shelf with
 * every code's origin the service's.
 *
 * **No network is reached by this file, and no reply of the service is in it.** The source is handed a fetch that
 * answers as the service answers, with replies built here by hand in the shape read off the service: a search's
 * `SearchGlobalDevicesResult.Matches`, each match's `Manufacturer`, `DeviceModel`, `DeviceType`, `Id.Value` and
 * `GlobalLanguageVersionId`, and a device's `GetGlobalLanguageCommandsResult`, each command's `Name` and `KeyCode`,
 * `reference/logitech/service.md`. The devices, their ids and their codes are made up for this file.
 *
 * **What is claimed.**
 *
 * * A search signs in once with the credentials the application gives, asked for then, asks the service's search
 *   with what was typed, and gives each match ranked by the fit every source ranks by, under the least fit dropped,
 *   naming the service as its source and the device by its manufacturer, model and the service's id.
 * * A fetch asks for the commands of that device's language and carries those whose family our rhythm table
 *   rebuilds, naming each other command with why, and the timing, power and inputs it does not read; it carries no
 *   protocol definition. The device goes into a document, which checks clean, and onto the shelf, every code of the
 *   entry the service's and stated. A device asked for again by its entry is searched for and taken by its id.
 * * One search asks the archive from the lab's sample, decision 42, the service and the person's own shelf at once,
 *   and each result says which of the three it came from.
 * * The source asks nothing for a query naming nothing or the model alone, which the service's search answered with
 *   nothing when tried, sends no request but the sign in, the search and the commands, stops for good at `ErrorCode`
 *   5, and a sign in refused fails this source alone in a search.
 *
 * **Where the shapes and the two facts the source leans on come from.** The field names were read off replies of the
 * service to its two calls. That a match's `DeviceType` is the archive's number for the kind of device was measured on
 * one search reply of twelve matches, each held against the archive's record of the same catalogue id: twelve of
 * twelve. That the search wants a manufacturer was measured on 28 November 2026 by one live run through this source,
 * reads only, four requests ten seconds apart: the sign in; a search for a television's model with no manufacturer,
 * which answered with no device; the same search naming the manufacturer, which listed ten, that television among
 * them; and its commands, 73, every one carried and every one the same name and code as the archive's copy of that
 * device holds, which made a shelf entry with no problem and every code the service's. So the source refuses a model
 * typed alone rather than spend a request on it.
 *
 * **What is not claimed**: that the service answers so today, or that another search type answers a model alone,
 * which was not tried; nothing in the suite reaches the service.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { IR_ARCHIVE_SAMPLE, skipWithoutIrArchiveSample } from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import { archiveSourceAt, findDevices, library, recipe, type DeviceSource } from '@freeharmony-sdk/config/node';

import { LOGITECH_SOURCE_NAME, logitechServiceSource } from '../../src/logitech.ts';

/** A made up search match in the service's shape. */
function match(manufacturer: string, model: string, id: number, type: number) {
  return {
    DeviceModel: model,
    DeviceType: type,
    Manufacturer: manufacturer,
    GlobalLanguageVersionId: { IsPersisted: true, Value: id + 1000, VersionId: id + 1000 },
    Id: { IsPersisted: true, Value: id },
    IsMultiCode: false,
  };
}

/** A made up command in the service's shape. */
function command(name: string, keycode: string | null) {
  return {
    Name: name,
    KeyCode: keycode,
    Raw: null,
    IsLearned: false,
  };
}

const MATCHES = [
  match('Sony', 'KDL-32W705B', 101, 1),
  match('Sony', 'KDL-32W700B', 102, 1),
  match('Sony', 'STR-DH590', 103, 5),
  // A near namesake the service lists for a search of its own and no fit of ours takes.
  match('Panasonic', 'TX-P42GT30E', 104, 1),
];

const COMMANDS = [
  command('PowerToggle', 'G:Sony 12 Bit:()(0x950)():3'),
  command('VolumeUp', 'G:Sony 12 Bit:()(0x490)():3'),
  // A family our rhythm table does not rebuild, and a command with no code.
  command('Odd', 'G:Daewoo 16 Bit:()(0x32_1x0F)():3'),
  command('Learned', null),
];

/** What the pretend service was asked: each operation and the body it was sent. */
interface Asked {
  readonly operation: string;
  readonly body: Record<string, unknown>;
}

/**
 * A fetch that answers as the service does: a sign in setting the session's cookie, the search and the commands, or
 * the reply `replies` names for an operation instead. Every request is listed.
 */
function pretendService(replies: Readonly<Record<string, Response>> = {}) {

  const asked: Asked[] = [];

  const fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {

    const operation = String(input).split('/').at(-1)!;
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;

    asked.push({ operation, body });

    const given = replies[operation];

    if (given !== undefined) return given;

    if (operation === 'LoginUser') {
      return new Response('{"LoginUserResult":{}}', {
        status: 200,
        headers: { 'Set-Cookie': 'session=made-up; Path=/' },
      });
    }

    const result = operation === 'SearchGlobalDevices'
      ? { SearchGlobalDevicesResult: { Matches: MATCHES, Status: 0 } }
      : { GetGlobalLanguageCommandsResult: COMMANDS };

    return new Response(JSON.stringify(result), { status: 200 });

  };

  return { asked, fetch };

}

/** The source over a pretend service, with credentials counted as they are asked for. */
function sourceOver(service: ReturnType<typeof pretendService>) {

  let asks = 0;

  const source = logitechServiceSource({
    credentials: () => {
      asks++;
      return { email: 'person@example.invalid', password: 'made-up' };
    },
    fetch: service.fetch as typeof fetch,
    gapMs: 0,
  });

  return { source, asks: () => asks };

}

test('a search signs in once, asks the service\'s search, and ranks its matches by the fit every source ranks by', async () => {

  const service = pretendService();
  const { source, asks } = sourceOver(service);

  assert.equal(source.name, LOGITECH_SOURCE_NAME);

  const found = await source.find({ manufacturer: 'Sony', model: 'KDL-32W705B' });

  // The television typed, exactly, first; its neighbour of the series with one digit apart; the receiver and the
  // Panasonic, which our fit does not take, left out.
  assert.deepEqual(found.map((one) => [one.source, one.entry, one.manufacturer, one.model, one.type, one.match]), [
    ['logitech', 'Sony/KDL-32W705B-101', 'Sony', 'KDL-32W705B', 'Television', 1],
    ['logitech', 'Sony/KDL-32W700B-102', 'Sony', 'KDL-32W700B', 'Television', 0.9],
  ]);

  // What the search was sent, and that the sign in came first and once.
  assert.deepEqual(service.asked.map((one) => one.operation), ['LoginUser', 'SearchGlobalDevices']);
  assert.deepEqual(service.asked[1]!.body, {
    manufacturer: 'Sony',
    modelNumber: 'KDL-32W705B',
    deviceType: 0,
    searchType: 3,
    maxResults: 50,
  });

  // A kind asked for holds; still one sign in.
  const receivers = await source.find({ manufacturer: 'Sony', model: 'STR-DH590', type: 'StereoReceiver' });

  assert.deepEqual(receivers.map((one) => one.entry), ['Sony/STR-DH590-103']);
  assert.equal(asks(), 1);

});

test('a fetch carries the commands our rhythm table rebuilds, names the rest, and becomes a document\'s device and a shelf entry', async () => {

  const service = pretendService();
  const { source } = sourceOver(service);
  const [television] = await source.find({ manufacturer: 'Sony', model: 'KDL-32W705B', limit: 1 });
  const carried = await source.fetch(television!);

  // The language of that device asked for, as the search gave it.
  assert.deepEqual(service.asked.at(-1), {
    operation: 'GetGlobalLanguageCommands',
    body: { globalLanguageVersionId: { IsPersisted: true, Value: 1101, VersionId: 1101 } },
  });

  assert.equal(carried.source, 'logitech');
  assert.equal(carried.entry, 'Sony/KDL-32W705B-101');
  assert.deepEqual(carried.definition.record, {
    manufacturer: 'Sony',
    model: 'KDL-32W705B',
    deviceType: 1,
    globalDeviceId: 101,
    codeset: 'logitech/1101',
  });
  assert.deepEqual(carried.definition.commands.map((one) => one.name), ['PowerToggle', 'VolumeUp']);
  assert.deepEqual(carried.protocols, []);
  assert.deepEqual(carried.notCarried, [
    { command: 'Odd', reason: 'its family, Daewoo 16 Bit, is one our rhythm table does not rebuild, and the service serves no definition of it' },
    { command: 'Learned', reason: 'the service gives it no code' },
    { reason: 'its timing, power and inputs: the service states them in the device\'s features, which this source does not read yet, so a build refuses the device until they are stated' },
  ]);

  // Into a document, which checks clean.
  const document = recipe.addDevice(recipe.create({ name: 'Harmony One', skin: 54 }), {
    name: 'Television',
    device: carried,
  }).document;

  assert.deepEqual(recipe.check(document), []);

  // Onto the shelf, every code's origin the service's and stated, the entry checking clean with no definition carried.
  const entry = library.fromCatalogue(carried);

  assert.deepEqual(library.check(entry), []);
  assert.deepEqual([entry.manufacturer, entry.model, entry.name], ['Sony', 'KDL-32W705B', 'KDL-32W705B']);
  assert.deepEqual(library.codeOrigins(entry), [
    { command: 'PowerToggle', origin: 'logitech', stated: true },
    { command: 'VolumeUp', origin: 'logitech', stated: true },
  ]);

});

test('a device asked for again by its entry is searched for and taken by its id, and one the service no longer lists is refused', async () => {

  const service = pretendService();
  const { source } = sourceOver(service);
  const again = {
    source: 'logitech',
    entry: 'Sony/KDL-32W700B-102',
    manufacturer: 'Sony',
    model: 'KDL-32W700B',
    match: 1,
  };

  assert.equal((await source.fetch(again)).definition.record['globalDeviceId'], 102);
  assert.deepEqual(service.asked.map((one) => one.operation), ['LoginUser', 'SearchGlobalDevices', 'GetGlobalLanguageCommands']);

  await assert.rejects(() => source.fetch({ ...again, entry: 'Sony/KDL-32W700B-999' }), /lists no device Sony\/KDL-32W700B-999 any more/);
  await assert.rejects(() => source.fetch({ ...again, entry: 'Sony/KDL-32W700B' }), /is no device of Logitech's service/);
  await assert.rejects(() => source.fetch(again, { version: '2' }), /offers no versions/);

});

test('a query naming nothing or the model alone asks for nothing, and the source sends no request but the sign in, the search and the commands', async () => {

  const service = pretendService();
  const { source, asks } = sourceOver(service);

  await assert.rejects(() => source.find({ type: 'Television' }), /names neither a manufacturer nor a model/);
  await assert.rejects(() => source.find({ model: 'KDL-32W705B' }), /by the model alone is not built/);

  assert.equal(asks(), 0);
  assert.equal(service.asked.length, 0);

  const [one] = await source.find({ manufacturer: 'Sony', model: 'KDL-32W705B', limit: 1 });

  await source.fetch(one!);

  assert.deepEqual(
    [...new Set(service.asked.map((asked) => asked.operation))].sort(),
    ['GetGlobalLanguageCommands', 'LoginUser', 'SearchGlobalDevices'],
  );

});

test('ErrorCode 5 stops the source for good, and a sign in refused fails this source alone in a search', async () => {

  // The service's warning before it blocks: the search answers it, and nothing more is asked.
  const stopping = pretendService({
    SearchGlobalDevices: new Response('{"ErrorCode":5,"Message":"made up"}', { status: 400 }),
  });
  const { source } = sourceOver(stopping);

  await assert.rejects(() => source.find({ manufacturer: 'Sony' }), /ErrorCode 5, which means stop/);

  const before = stopping.asked.length;

  await assert.rejects(() => source.find({ manufacturer: 'Sony' }), /ErrorCode 5, which means stop/);

  assert.equal(stopping.asked.length, before, 'nothing asked after the stop');

  // A sign in the service refuses: the search reports it for this source and the shelf's results stand.
  const refusing = pretendService({ LoginUser: new Response('{}', { status: 401 }) });
  const shelf: DeviceSource = {
    name: 'library',
    find: async () => [{ source: 'library', entry: 'mine', manufacturer: 'Sony', model: 'KDL-32W705B', match: 1 }],
    fetch: async () => { throw new Error('not fetched here'); },
  };
  const search = await findDevices([sourceOver(refusing).source, shelf], { manufacturer: 'Sony', model: 'KDL-32W705B' });

  assert.deepEqual(search.found.map((one) => one.source), ['library']);
  assert.deepEqual(search.failed, [{ source: 'logitech', message: 'login refused, status 401' }]);

});

test('one search asks the archive, Logitech\'s service and the person\'s own shelf at once, each result naming its source',
  skipWithoutIrArchiveSample(), async () => {

    proves(82, 'every');

    const archive = archiveSourceAt(IR_ARCHIVE_SAMPLE!);
    const { source: service } = sourceOver(pretendService());
    const [inArchive] = await archive.find({ manufacturer: 'Sony', model: 'KDL-32W705B', limit: 1 });
    const shelfEntry = library.fromCatalogue(await archive.fetch(inArchive!), { name: 'Living room TV' });
    const shelf = library.shelfSource([shelfEntry]);

    const search = await findDevices([archive, service, shelf], { manufacturer: 'Sony', model: 'KDL-32W705B' });
    const exact = search.found.filter((one) => one.match === 1);

    assert.deepEqual(search.failed, []);
    assert.deepEqual(exact.map((one) => [one.source, one.entry === shelfEntry.id ? 'the entry' : one.entry]), [
      ['archive', 'Sony/KDL-32W705B'],
      ['library', 'the entry'],
      ['logitech', 'Sony/KDL-32W705B-101'],
    ]);
    assert.ok(search.found.every((one) => ['archive', 'library', 'logitech'].includes(one.source)));

  });
