/**
 * **Logitech's service as a source of devices**, `logitechServiceSource` on `@freeharmony-sdk/remote/logitech`,
 * requirement R82: found beside the other sources, fetched as a document carries a device, and put on the shelf with
 * every code's origin the service's.
 *
 * **No network is reached by this file, and no reply of the service is in it.** The source is handed a fetch that
 * answers as the service answers, with replies built here by hand in the shape read off the service: a search's
 * `SearchGlobalDevicesResult.Matches`, each match's `Manufacturer`, `DeviceModel`, `DeviceType`, `Id.Value` and
 * `GlobalLanguageVersionId`; a device's `GetGlobalLanguageCommandsResult`, each command's `Name` and `KeyCode`; its
 * `CopyFeaturesFromGlobalDeviceResult`, a power, an input and a channel entry feature, each naming the version of the
 * device in `GlobalDeviceVersionId`, with their actions typed by `__type` and ordered by `Order`; and the
 * `GetGlobalDevicesResult` row of that version, its delays and repeat counts, `reference/logitech/service.md`. The
 * devices, their ids, their codes and their features are made up for this file.
 *
 * **What is claimed.**
 *
 * * A search signs in once with the credentials the application gives, asked for then, asks the service's search
 *   with what was typed, and gives each match ranked by the fit every source ranks by, under the least fit dropped,
 *   naming the service as its source and the device by its manufacturer, model and the service's id.
 * * A fetch asks for the commands of that device's language and carries those whose family our rhythm table
 *   rebuilds, naming each other command with why; it carries no protocol definition. It asks for the device's
 *   features with device 0 and the device's own id, and for the catalogue row of the version the features name, and
 *   its record carries the timing, power, inputs and channel entry the archive's record would, written as the
 *   archive writes them. The device goes into a document, which checks clean, and onto the shelf, every code of the
 *   entry the service's and stated; with an activity it builds for a Harmony 650 and a Harmony Touch. A device asked
 *   for again by its entry is searched for and taken by its id.
 * * A features or row read the service answers with no result leaves that part out, named with why, and the device
 *   still fetches; `ErrorCode` 5 on either stops the source as on any read.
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
 * **A device fetched whole, measured the same day by a second live run**, reads only, each request ten seconds after
 * the one before over both sessions: a television and a receiver of the archive's sample, the Sony KDL-32W705B and
 * the Denon AVR-X4800H, each searched for and fetched with its commands, its features and its catalogue row, and the
 * account's device list read before the first features read and after the last, in a session of its own. The device
 * list was the same before and after, the same ids in every record, so the features read changed nothing. Against the
 * sample's records: the television's power, inputs and channel entry the same, its 11 inputs with their steps, and its
 * timing the same in 8 of its 9 fields, the ninth `minRepeats`, which the row now states and the sample's record does
 * not; the receiver's timing and power the same, and 17 of its 19 inputs, two stated otherwise; neither device has
 * states and the receiver no channel entry, from either source. Their 73 and 118 commands were every one the same name
 * and code as the sample's, and nothing was left out. Put into one document with an activity watching the television
 * with the receiver's sound, the document checked clean and built for a Harmony 650, a configuration, and for a
 * Harmony Touch, its documents, in memory. The run before it stopped after the television on an error of the script's
 * own and sent seven requests; nineteen were sent in all. What the two differing inputs differ in was not printed and
 * is not known; on the capture's answers for the receiver the projection states its record alike, so they are the
 * service's answers today against the capture's.
 *
 * **What is not claimed**: that the service answers so today, or that another search type answers a model alone,
 * which was not tried; nothing in the suite reaches the service. That the features and the row a fetch reads become
 * what the archive's record of the same device states is the projection's claim, held over the archive's sample in
 * the codec's tests of `serviceDriving`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { IR_ARCHIVE_SAMPLE, skipWithoutIrArchiveSample, slow } from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import {
  archiveSourceAt,
  buildFromRecipe,
  findDevices,
  library,
  recipe,
  type CarriedDevice,
  type DeviceSource,
} from '@freeharmony-sdk/config/node';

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
  command('PowerOn', 'G:Sony 12 Bit:()(0xBA1)():3'),
  command('PowerOff', 'G:Sony 12 Bit:()(0xBA0)():3'),
  command('VolumeUp', 'G:Sony 12 Bit:()(0x490)():3'),
  command('InputHdmi1', 'G:Sony 12 Bit:()(0x2D0)():3'),
  command('Select', 'G:Sony 12 Bit:()(0xA70)():3'),
  // Commands no key holds, so a Harmony 650's device mode has a screen page of them, which its build reads fonts off.
  ...['Sync', 'Theater', 'Wide', 'Scene', 'Sleep'].map((name, at) => command(name, `G:Sony 12 Bit:()(0x${(0x100 + at).toString(16).toUpperCase()})():3`)),
  // A family our rhythm table does not rebuild, and a command with no code.
  command('Odd', 'G:Daewoo 16 Bit:()(0x32_1x0F)():3'),
  command('Learned', null),
];

/** A made up press, delay and state step in the service's shape: typed by `__type`, ordered by `Order`. */
const press = (name: string, order: number, duration: number | null = null) => ({
  __type: 'IRPressAction:#made.up',
  Order: order,
  IRCommandName: name,
  Duration: duration,
});
const pause = (ms: number, order: number) => ({
  __type: 'IRDelayAction:#made.up',
  Order: order,
  Delay: ms,
});

/** The version of the made up television the features name, as the service names a version. */
const VERSION = {
  IsPersisted: true,
  Value: 5101,
  IsDefault: false,
  VersionId: 2,
};

/** The made up television's features: discrete power held a second, one input behind a pause, and channel entry. */
const FEATURES = [
  {
    __type: 'PowerFeature:#made.up',
    GlobalDeviceVersionId: VERSION,
    PowerTypeId: 1,
    PowerOnActions: [press('PowerOn', 1, 1000)],
    PowerOffActions: [press('PowerOff', 1)],
    PowerToggleActions: null,
    PowerOnResetActions: [],
    PowerOnResetInputName: null,
    PowerOnDelay: 4000,
    ConnectedAppPowerOnDelay: 0,
  },
  {
    __type: 'InputFeature:#made.up',
    GlobalDeviceVersionId: VERSION,
    InputType: 1,
    InputDelay: 1000,
    CanSkipInputs: 0,
    // Stored out of order, as the service stores some lists: the archive sorts on Order.
    Inputs: [{ InputName: 'HDMI 1', InputOrder: 1, Actions: [press('InputHdmi1', 2), pause(500, 1)], PortTypes: [{ Name: 'HDMI', Attributes: [1] }] }],
    NextActions: [],
    PreviousActions: [],
    StartActions: [],
    FinishActions: [],
  },
  {
    __type: 'ChannelTuningFeature:#made.up',
    GlobalDeviceVersionId: VERSION,
    FixedDigits: null,
    FinishActions: [press('Select', 1)],
  },
];

/** The catalogue row of that version: its delays and its two repeat counts, the press count left 0 as the service leaves it. */
const ROW = {
  Id: 0,
  GlobalDeviceVersionId: VERSION,
  InterKeyDelay: 100,
  InterDeviceDelay: 500,
  HoldInterDeviceDelay: 0,
  PressMinRepeats: 0,
  MinRepeats: null,
  IsInterKeyDelayOptimized: null,
};

/** What the made up television's record states of its driving, written as the archive writes it. */
const DRIVING = {
  timing: {
    interKeyDelay: 100,
    interDeviceDelay: 500,
    holdInterDeviceDelay: 0,
    powerOnDelay: 4000,
    inputDelay: 1000,
    connectedAppPowerOnDelay: 0,
    pressMinRepeats: 3,
    isInterKeyDelayOptimized: false,
  },
  power: {
    type: 'discrete',
    on: [{ command: 'PowerOn', durationMs: 1000 }],
    off: ['PowerOff'],
  },
  inputs: {
    type: 1,
    list: [{ name: 'HDMI 1', commands: [{ delayMs: 500 }, 'InputHdmi1'], ports: ['HDMI'] }],
  },
  channelTuning: { finish: ['Select'] },
};

/** What the pretend service was asked: each operation, the manager it is on, and the body it was sent. */
interface Asked {
  readonly operation: string;
  readonly manager: string;
  readonly body: Record<string, unknown>;
}

/**
 * A fetch that answers as the service does: a sign in setting the session's cookie, the search and the commands, or
 * the reply `replies` names for an operation instead. Every request is listed.
 */
function pretendService(replies: Readonly<Record<string, Response>> = {}) {

  const asked: Asked[] = [];

  const fetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {

    const parts = String(input).split('/');
    const operation = parts.at(-1)!;
    const manager = parts.find((one) => one.endsWith('.svc'))!;
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;

    asked.push({ operation, manager, body });

    const given = replies[operation];

    if (given !== undefined) return given;

    if (operation === 'LoginUser') {
      return new Response('{"LoginUserResult":{}}', {
        status: 200,
        headers: { 'Set-Cookie': 'session=made-up; Path=/' },
      });
    }

    const results: Record<string, unknown> = {
      SearchGlobalDevices: { SearchGlobalDevicesResult: { Matches: MATCHES, Status: 0 } },
      GetGlobalLanguageCommands: { GetGlobalLanguageCommandsResult: COMMANDS },
      CopyFeaturesFromGlobalDevice: { CopyFeaturesFromGlobalDeviceResult: FEATURES },
      GetGlobalDevices: { GetGlobalDevicesResult: [ROW] },
    };

    return new Response(JSON.stringify(results[operation] ?? {}), { status: 200 });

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

  // The language of that device asked for, as the search gave it; its features with device 0 and its own id; and the
  // row of the version the features name, each on its own manager.
  assert.deepEqual(service.asked.slice(-3), [
    {
      operation: 'GetGlobalLanguageCommands',
      manager: 'DeviceManager.svc',
      body: { globalLanguageVersionId: { IsPersisted: true, Value: 1101, VersionId: 1101 } },
    },
    {
      operation: 'CopyFeaturesFromGlobalDevice',
      manager: 'UserFeatureManager.svc',
      body: { deviceId: { IsPersisted: false, Value: 0 }, globalDeviceVersionId: { IsPersisted: true, Value: 101 } },
    },
    {
      operation: 'GetGlobalDevices',
      manager: 'GlobalDeviceManager.svc',
      body: { deviceVersionIds: [VERSION] },
    },
  ]);

  assert.equal(carried.source, 'logitech');
  assert.equal(carried.entry, 'Sony/KDL-32W705B-101');
  assert.deepEqual(carried.definition.record, {
    manufacturer: 'Sony',
    model: 'KDL-32W705B',
    deviceType: 1,
    globalDeviceId: 101,
    codeset: 'logitech/1101',
    ...DRIVING,
  });
  assert.deepEqual(carried.definition.commands.map((one) => one.name), [
    'PowerOn',
    'PowerOff',
    'VolumeUp',
    'InputHdmi1',
    'Select',
    'Sync',
    'Theater',
    'Wide',
    'Scene',
    'Sleep',
  ]);
  assert.deepEqual(carried.protocols, []);
  assert.deepEqual(carried.notCarried, [
    { command: 'Odd', reason: 'its family, Daewoo 16 Bit, is one our rhythm table does not rebuild, and the service serves no definition of it' },
    { command: 'Learned', reason: 'the service gives it no code' },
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
  assert.equal(library.codeOrigins(entry).length, 10);
  assert.ok(library.codeOrigins(entry).every((one) => one.origin === 'logitech' && one.stated));

});

/** The references' invented account, which a Harmony Touch's documents carry the identifiers of. */
const ACCOUNT = JSON.parse(readFileSync(new URL('../../../config/test/references/john-doe-account.json', import.meta.url), 'utf8')) as never;

/** A document for `model` holding the device from the service and an activity watching it on its HDMI input. */
function watching(model: { readonly name: string }, device: CarriedDevice) {

  const added = recipe.addDevice(recipe.create(model), {
    name: 'Television',
    device,
  });
  const id = added.document.devices[0]!.id!;

  return recipe.addActivity(added.document, {
    name: 'Watch TV',
    type: 'WatchTV',
    devices: [{ device: id, input: 'HDMI 1', roles: ['Display'] }],
  }).document;

}

test('a device fetched from the service with an activity checks clean and builds for a Harmony 650 and a Harmony Touch', slow(), async () => {

  const { source } = sourceOver(pretendService());
  const [television] = await source.find({ manufacturer: 'Sony', model: 'KDL-32W705B', limit: 1 });
  const carried = await source.fetch(television!);

  const h650 = watching({ name: 'Harmony 650' }, carried);

  assert.deepEqual(recipe.check(h650), []);
  assert.equal(buildFromRecipe(h650, { builtAt: '2026-11-28T09:00:00', record: false }).kind, 'configuration');

  const touch = watching({ name: 'Harmony Touch' }, carried);

  assert.deepEqual(recipe.check(touch), []);
  assert.equal(buildFromRecipe(touch, { builtAt: '2026-11-28T09:00:00', account: ACCOUNT }).kind, 'documents');

  // The control: the same device without its driving, as the source gave it before it read the features, is refused.
  const { timing: _timing, power: _power, inputs: _inputs, channelTuning: _tuning, ...bare } = carried.definition.record;
  const undriven = { ...carried, definition: { ...carried.definition, record: bare } };

  assert.throws(() => buildFromRecipe(watching({ name: 'Harmony 650' }, undriven), { builtAt: '2026-11-28T09:00:00', record: false }), /timing/);

});

test('a features or row read answered with no result leaves that part out with why, and the device still fetches', async () => {

  const noFeatures = pretendService({ CopyFeaturesFromGlobalDevice: new Response('{}', { status: 500 }) });
  const first = sourceOver(noFeatures).source;
  const [one] = await first.find({ manufacturer: 'Sony', model: 'KDL-32W705B', limit: 1 });
  const withoutFeatures = await first.fetch(one!);

  assert.deepEqual(Object.keys(withoutFeatures.definition.record), ['manufacturer', 'model', 'deviceType', 'globalDeviceId', 'codeset']);
  assert.equal(withoutFeatures.definition.commands.length, 10);
  assert.deepEqual(withoutFeatures.notCarried?.at(-1), {
    reason: 'its power, inputs, channel entry, states and timing: Logitech\'s service answered CopyFeaturesFromGlobalDevice with status 500 and no result',
  });
  assert.ok(!noFeatures.asked.some((asked) => asked.operation === 'GetGlobalDevices'), 'no row asked for with no version named');

  const noRow = pretendService({ GetGlobalDevices: new Response('{}', { status: 500 }) });
  const second = sourceOver(noRow).source;
  const [two] = await second.find({ manufacturer: 'Sony', model: 'KDL-32W705B', limit: 1 });
  const withoutRow = await second.fetch(two!);
  const { timing: _timing, ...rest } = DRIVING;

  assert.deepEqual(withoutRow.definition.record, {
    manufacturer: 'Sony',
    model: 'KDL-32W705B',
    deviceType: 1,
    globalDeviceId: 101,
    codeset: 'logitech/1101',
    ...rest,
  });
  assert.deepEqual(withoutRow.notCarried?.at(-1), {
    reason: 'its timing: Logitech\'s service answered GetGlobalDevices with status 500 and no result',
  });

  // ErrorCode 5 on the features read stops the source as on any read.
  const stopping = pretendService({ CopyFeaturesFromGlobalDevice: new Response('{"ErrorCode":5}', { status: 400 }) });
  const third = sourceOver(stopping).source;
  const [three] = await third.find({ manufacturer: 'Sony', model: 'KDL-32W705B', limit: 1 });

  await assert.rejects(() => third.fetch(three!), /CopyFeaturesFromGlobalDevice with ErrorCode 5, which means stop/);
  await assert.rejects(() => third.find({ manufacturer: 'Sony' }), /which means stop/);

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
  assert.deepEqual(service.asked.map((one) => one.operation), [
    'LoginUser',
    'SearchGlobalDevices',
    'GetGlobalLanguageCommands',
    'CopyFeaturesFromGlobalDevice',
    'GetGlobalDevices',
  ]);

  await assert.rejects(() => source.fetch({ ...again, entry: 'Sony/KDL-32W700B-999' }), /lists no device Sony\/KDL-32W700B-999 any more/);
  await assert.rejects(() => source.fetch({ ...again, entry: 'Sony/KDL-32W700B' }), /is no device of Logitech's service/);
  await assert.rejects(() => source.fetch(again, { version: '2' }), /offers no versions/);

});

test('a query naming nothing or the model alone asks for nothing, and the source sends no request but the sign in, the search and a device\'s three reads', async () => {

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
    ['CopyFeaturesFromGlobalDevice', 'GetGlobalDevices', 'GetGlobalLanguageCommands', 'LoginUser', 'SearchGlobalDevices'],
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
