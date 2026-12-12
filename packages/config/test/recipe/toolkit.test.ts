/**
 * The FHSDK's contracts, which come first and which FreeHarmony is built against, as far as the codec holds them: the
 * document toolkit, `recipe` on the main entry, and the device search, each function there to be called and refusing by
 * name while nothing is behind it.
 *
 * **What is claimed.** That every function of the toolkit and of the search exists on the entry an application
 * imports, and that calling one that is not built throws `NotBuiltError` naming the function as an application
 * calls it. The lists below are exact, so they are also the measure of what is
 * left: a function that gets built moves from one list to the other in the same diff, and a function added to the
 * toolkit without a line here fails.
 *
 * **The functions that are built**, each on documents made up here, which need no lab and no catalogue: a fresh
 * document and an opened one; a device and an activity added, renamed, changed, moved and removed, with everything
 * that named a device following its new name or settled when it goes; a key's choice stated, replaced and given
 * back; the lists, a device's commands and inputs, what uses something; and the check with every problem it knows,
 * each beside the same document without the fault. A member of a built function that nothing reads yet is held to
 * its own refusal by name, and so is every change to a document that carries a remote's own documents' part. A change
 * is held to three things every time: what it returns, that the document it was given is untouched, and that what
 * it returns reads as a recipe, since a document goes to disk and comes back through `readRecipe`.
 *
 * **What is not claimed.** That any of the signatures is right. A contract is proven by the path that runs through
 * it on two remotes, one of each kind of family, and whatever does not fit is changed before a version is released.
 *
 * Beside it, the two fields the toolkit's addressing adds to the recipe: an id per device and activity, and the
 * format's version, read and refused as `readRecipe` reads and refuses everything else.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import {
  NotBuiltError, RECIPE_VERSION, RecipeError, capabilitiesOf, fetchDevice, findDevices, networkArchiveSource, readRecipe, recipe,
} from '../../src/index.ts';
import type { Recipe } from '../../src/index.ts';
import { archiveSourceAt } from '../../src/node.ts';

/** Every function of the toolkit that is not built. */
const NOT_BUILT: readonly string[] = ['setLook'];

/**
 * The functions of the toolkit that are built, each held by a test of its own below, but the questions about keys and
 * screens, `key`, `keys` and `screen`, which `toolkitkeys.test.ts` beside this file holds on the two reference documents,
 * the changes of a document's version 2 fields on both, `toolkitchanges.test.ts`, and the remote's own settings,
 * `settings` and `setSetting` judged by the model's family, `toolkitsettings.test.ts`, an activity's switch and its
 * attention mark, `markAttention` and `clearAttention` among them, `toolkitattention.test.ts`, and a device's favourite
 * channels, `favourites` and `setFavourites`, `toolkitfavourites.test.ts`, and a screen's subscreens, `addSubscreen`,
 * `setSubscreen`, `moveEntry` and `removeSubscreen`, `toolkitsubscreens.test.ts`, and a device made of learned commands,
 * `learnedDevice` and `commandsToTeach`, `learneddevice.test.ts`, and the whole maps the toolkit writes and resets,
 * `resetKeys`, `toolkitwholemaps.test.ts`.
 */
const BUILT = [
  'activities', 'addActivity', 'addDevice', 'addSequence', 'addSubscreen', 'check', 'clearAttention', 'codeOfCapture', 'commands', 'commandsToTeach',
  'create', 'devices', 'favourites', 'inputs', 'key',
  'keyNames', 'keys', 'learnedDevice', 'markAttention', 'move', 'moveEntry', 'open', 'refreshDevice', 'remove', 'removeSubscreen', 'resetKeys',
  'screen', 'sequences',
  'setActivity', 'setDevice', 'setDeviceCommand', 'setFavourites', 'setKey', 'setLanguage', 'setScreen', 'setSequence', 'setSetting',
  'setSubscreen', 'settings', 'takeSavedDelays', 'unfilled', 'uses',
];

/** What a call threw, or undefined where it returned. A promise that rejects counts as a throw. */
async function refusal(call: () => unknown): Promise<unknown> {
  try {
    await call();
    return undefined;
  } catch (error) {
    return error;
  }
}

/** Hold one refusal to the contract's form: the class and the name as called. */
function assertNotBuilt(error: unknown, contract: string): void {
  assert.ok(error instanceof NotBuiltError, `${contract} did not refuse as a function that is not built`);
  assert.equal(error.contract, contract);
  // The sentence names no requirement number.
  assert.equal(error.message, `${contract} is not built yet`);
  assert.doesNotMatch(error.message, /\bR[0-9]+\b/);
}

test('every function of the document toolkit is on the main entry and refuses by name', async () => {
  const toolkit = recipe as unknown as Record<string, unknown>;
  // A class is a function too; the one the toolkit exports is its refusal of a change, which is not called here.
  const functions = Object.keys(toolkit).filter((name) => typeof toolkit[name] === 'function' && name !== 'ChangeRefused').sort();
  // Every function is in exactly one of the two lists: built, or refusing as not built.
  assert.deepEqual(functions, [...NOT_BUILT, ...BUILT].sort());
  assert.deepEqual(BUILT.filter((name) => NOT_BUILT.includes(name)), []);
  for (const name of NOT_BUILT) {
    // No argument at all: a function that is not built refuses before it reads one.
    const error = await refusal(() => (toolkit[name] as () => unknown)());
    assertNotBuilt(error, `recipe.${name}`);
  }
});

test('the device search is built whole: the search, the fetch, the disk\'s source and the network\'s refuse nothing as not built', async () => {
  const cache = { get: async () => undefined, set: async () => undefined };
  // Held by `test/catalogue/search.test.ts` and `network.test.ts`: none of the four refuses as a function that is not
  // built. The network's source is made without anything being fetched.
  assert.equal(networkArchiveSource({ fetch: async () => new Uint8Array(), cache }).name, 'archive');
  assert.deepEqual(await findDevices([], {}), { found: [], failed: [] });
  assert.ok(!((await refusal(() => fetchDevice([], { source: 'archive', entry: 'a/b', manufacturer: 'a', model: 'b', match: 1 }))) instanceof NotBuiltError));
  assert.equal(archiveSourceAt('/nowhere').name, 'archive');
});

test('the control: a function that answers, and one that refuses some other way, are both seen', async () => {
  assert.equal(await refusal(() => 1), undefined);
  assert.throws(() => assertNotBuilt(undefined, 'recipe.check'), /did not refuse as a function that is not built/);
  assert.throws(() => assertNotBuilt(new RecipeError('no'), 'recipe.check'), /did not refuse as a function that is not built/);
  // The right class under another name is not the contract's refusal either.
  assert.throws(() => assertNotBuilt(new NotBuiltError('recipe.checks'), 'recipe.check'));
});

test('a problem code is stated once, and the toolkit\'s refusal of a change is a recipe error with its place', () => {
  assert.equal(new Set(recipe.PROBLEM_CODES).size, recipe.PROBLEM_CODES.length);
  const refused = new recipe.ChangeRefused('over-limit', { kind: 'document' }, 'a device more than the model holds');
  assert.ok(refused instanceof RecipeError);
  assert.deepEqual([refused.reason, refused.place, refused.message], ['over-limit', { kind: 'document' }, 'a device more than the model holds']);
});

/** The least a recipe is, with one device and one activity that uses it. */
const least = (): Record<string, unknown> => ({
  model: { name: 'Harmony 650' },
  devices: [{ name: 'Television', device: 'Sony/KDL-32W705B' }],
  activities: [{ name: 'Watch TV', type: 'WatchTV', devices: [{ device: 'Television', roles: [] }] }],
});

test('a recipe carries an id per device and activity and its format\'s version, and reads as before without them', () => {
  // Version 2 adds the fields of one shape for every model, and reads a document of version 1 as before.
  assert.equal(RECIPE_VERSION, 2);
  const plain = readRecipe(least());
  assert.deepEqual([plain.version, plain.devices[0]!.id, plain.activities[0]!.id], [undefined, undefined, undefined]);
  const json = least();
  json['version'] = 1;
  (json['devices'] as Record<string, unknown>[])[0]!['id'] = 'd1';
  (json['activities'] as Record<string, unknown>[])[0]!['id'] = 'a1';
  const read = readRecipe(json);
  assert.deepEqual([read.version, read.devices[0]!.id, read.activities[0]!.id], [1, 'd1', 'a1']);
  // Written out and read again it is the same document: an id and the version are data like the rest.
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(read))), read);
});

test('a version this does not read, an id that is no name, and one id on two devices or two activities are refused', () => {
  const withVersion = (version: unknown): Record<string, unknown> => ({ ...least(), version });
  assert.throws(() => readRecipe(withVersion(3)), /is of version 3, and this reads up to 2/);
  assert.throws(() => readRecipe(withVersion(0)), /version is not a whole number from 1/);
  assert.throws(() => readRecipe(withVersion('1')), /version is not a whole number from 1/);
  const twoDevices = least();
  twoDevices['devices'] = [{ id: 'd1', name: 'Television', device: 'Sony/KDL-32W705B' }, { id: 'd1', name: 'Receiver', device: 'Denon/AVR-1912' }];
  assert.throws(() => readRecipe(twoDevices), /two of the devices have one id/);
  const twoActivities = least();
  const activity = (twoActivities['activities'] as Record<string, unknown>[])[0]!;
  twoActivities['activities'] = [{ ...activity, id: 'a1' }, { ...activity, id: 'a1', name: 'Listen' }];
  assert.throws(() => readRecipe(twoActivities), /two of the activities have one id/);
  const emptyId = least();
  (emptyId['devices'] as Record<string, unknown>[])[0]!['id'] = '';
  assert.throws(() => readRecipe(emptyId), /device 1's id is not a name/);
  // The control: the same recipe with two different ids reads.
  twoDevices['devices'] = [{ id: 'd1', name: 'Television', device: 'Sony/KDL-32W705B' }, { id: 'd2', name: 'Receiver', device: 'Denon/AVR-1912' }];
  assert.equal(readRecipe(twoDevices).devices.length, 2);
});

// ---------------------------------------------------------------------------------------------------
// The functions that are built
// ---------------------------------------------------------------------------------------------------

type Json = Record<string, unknown>;

/** The timing block every record of the catalogue carries, made up. */
const TIMING = {
  interKeyDelay: 100, interDeviceDelay: 500, holdInterDeviceDelay: 0, inputDelay: 0,
  connectedAppPowerOnDelay: 0, pressMinRepeats: 3, isInterKeyDelayOptimized: false,
};

/**
 * A made up device as a search would fetch it: a record with one input, a power switched on and off, three commands,
 * and its protocol. The power is stated since a build composes every device with one, and the check lists a device
 * whose power it does not take.
 */
/**
 * The protocol the made up devices' codes are written in, as the One's test setup carries it from the catalogue: a
 * device's whole map is worked out from its commands when it is added, which reads each code through its protocol.
 */
const SONY = (JSON.parse(readFileSync(new URL('../references/one-test.json', import.meta.url), 'utf8')) as { protocols: Json[] })
  .protocols.find((one) => one['name'] === 'Sony 12 Bit')!;

const carried = (entry: string): {
  source: string; entry: string;
  definition: { record: Json; commands: { name: string; keycode: string }[] }; protocols: Json[];
} => ({
  source: 'made up',
  entry,
  definition: {
    record: {
      codeset: 'codesets/aa/bb.json',
      timing: TIMING,
      power: { type: 'discrete', on: ['VolumeUp'], off: ['VolumeDown'] },
      inputs: { type: 0, list: [{ name: 'HDMI 1', commands: ['InputHdmi1'] }] },
    },
    commands: [
      { name: 'VolumeUp', keycode: 'G:Sony 12 Bit:()(0x112)():3' },
      { name: 'VolumeDown', keycode: 'G:Sony 12 Bit:()(0x113)():3' },
      { name: 'InputHdmi1', keycode: 'G:Sony 12 Bit:()(0x125)():3' },
    ],
  },
  protocols: [SONY],
});

/** The whole map in device mode a made up device is given on the Harmony One: its volume keys, and nothing elsewhere. */
const madeUpKeys = (name: string): Json[] => recipe.keyNames(recipe.create(ONE))
  .filter((one) => one.boundBy === 'both')
  .map((one) => ({
    key: one.key,
    action: one.key === 'VolumeUp' || one.key === 'VolumeDown' ? { device: name, command: one.key } : { nothing: true },
  }));

const ONE = { name: 'Harmony One', skin: 54 };

/** A document for the Harmony One with a television and a receiver, and one activity using both. */
function small(): ReturnType<typeof recipe.create> {
  let document = recipe.create(ONE);
  document = recipe.addDevice(document, { name: 'Television', device: carried('Made/TV') }).document;
  document = recipe.addDevice(document, { name: 'Receiver', device: carried('Made/AVR') }).document;
  return recipe.addActivity(document, {
    name: 'Watch TV', type: 'WatchTV',
    devices: [{ device: 'd1', input: 'HDMI 1', roles: ['Display'] }, { device: 'd2', roles: ['Volume'] }],
  }).document;
}

/** What a change refused with, as its reason and the place it names, or undefined where it did not refuse. */
function refused(call: () => unknown): [string, unknown] | undefined {
  try {
    call();
    return undefined;
  } catch (error) {
    if (!(error instanceof recipe.ChangeRefused)) throw error;
    return [error.reason, error.place];
  }
}

test('a fresh document is empty, states its model and the version, and reads as a recipe; a model nothing builds for is not built, and a name no model has is refused', () => {
  const fresh = recipe.create(ONE);
  // A document is made with an id of its own, another for each document made: the control is a second.
  assert.match(fresh.id ?? '', /^[0-9a-f]{32}$/);
  assert.notEqual(recipe.create(ONE).id, fresh.id);
  assert.deepEqual(fresh, { version: RECIPE_VERSION, id: fresh.id, model: { name: 'Harmony One', skin: 54 }, devices: [], activities: [] });
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(fresh))), fresh);
  // Opening a document keeps its id, and gives none to a document without one.
  assert.equal(recipe.open(JSON.parse(JSON.stringify(fresh))).id, fresh.id);
  const { id: _id, ...unnamed } = fresh;
  assert.equal(recipe.open(JSON.parse(JSON.stringify(unnamed))).id, undefined);
  assert.deepEqual(recipe.check(fresh), []);
  // A model named without its skin keeps none, as a recipe written by hand may.
  assert.deepEqual(recipe.create({ name: 'Harmony 350' }).model, { name: 'Harmony 350' });
  // A bench model no family serves yet is not built, the answer every call gives it; a name no model has names no
  // remote, and is refused with the registry's own sentence.
  assert.throws(() => recipe.create({ name: 'Harmony 525' }),
    (error: unknown) => error instanceof NotBuiltError && error.contract === 'recipe.create for the Harmony 525');
  assert.throws(() => recipe.create({ name: 'Harmony 9999' }), (error: unknown) => error instanceof RecipeError && /no model is called Harmony 9999/.test(error.message));
});

test('opening gives every device and activity without an id one, in order and past the highest given, and is the same the second time', () => {
  const json = least();
  json['devices'] = [
    { name: 'Television', device: 'Sony/KDL-32W705B' }, { id: 'd5', name: 'Receiver', device: 'Denon/AVR-1912' },
    { name: 'Player', device: 'Sony/BDP-S1' },
  ];
  const opened = recipe.open(json);
  assert.deepEqual(opened.devices.map((one) => one.id), ['d6', 'd5', 'd7']);
  assert.deepEqual(opened.activities.map((one) => one.id), ['a1']);
  // Opening brings a document up to the version this writes: version 2 only adds fields, so nothing else moves.
  assert.equal(opened.version, RECIPE_VERSION);
  // Everything but the ids and the version is as it was read.
  const strip = (one: Json): Json => { const { id: _id, ...rest } = one; return rest; };
  assert.deepEqual(opened.devices.map((one) => strip(one as unknown as Json)), readRecipe(json).devices.map((one) => strip(one as unknown as Json)));
  assert.deepEqual(recipe.open(JSON.parse(JSON.stringify(opened))), opened);
  // And what is not a recipe is refused as `readRecipe` refuses it.
  assert.throws(() => recipe.open({ model: { name: 'Harmony One' } }), /the recipe has no devices/);
});

test('a document that did not come through create or open is refused by name, since nothing in it has an address', () => {
  const unopened = readRecipe(least());
  for (const call of [
    () => recipe.check(unopened), () => recipe.devices(unopened), () => recipe.activities(unopened), () => recipe.unfilled(unopened),
    () => recipe.addDevice(unopened, { name: 'Receiver', device: carried('Made/AVR') }),
    () => recipe.addActivity(unopened, { name: 'Listen', type: 'ListenToMusic', devices: [] }),
    () => recipe.setKey(unopened, { owner: { device: 'd1' }, key: 'VolumeUp' }, 'default'),
  ]) {
    assert.throws(call, /device Television has no id: a document comes through recipe.open or recipe.create/);
  }
  // The control: the same document opened answers.
  assert.equal(recipe.devices(recipe.open(least())).length, 1);
});

test('a device is added last with its definition and its protocols, under the next id, and the document given is untouched', () => {
  const fresh = recipe.create(ONE);
  const before = JSON.stringify(fresh);
  const first = recipe.addDevice(fresh, { name: 'Television', device: carried('Made/TV') });
  assert.equal(JSON.stringify(fresh), before);
  assert.deepEqual(first.effects, []);
  // The definition kept with the source it was fetched from, and the device's whole map in device mode.
  assert.deepEqual(first.document.devices, [{
    id: 'd1',
    name: 'Television',
    device: 'Made/TV',
    definition: {
      ...carried('Made/TV').definition,
      source: 'made up',
    },
    keys: madeUpKeys('Television'),
  }]);
  assert.deepEqual(first.document.protocols, [SONY]);
  const second = recipe.addDevice(first.document, { name: 'Receiver', device: carried('Made/AVR') }).document;
  assert.deepEqual(second.devices.map((one) => [one.id, one.name, one.device]), [['d1', 'Television', 'Made/TV'], ['d2', 'Receiver', 'Made/AVR']]);
  // The protocol both devices name is carried once.
  assert.deepEqual(second.protocols, [SONY]);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(second))), second);
  assert.deepEqual(recipe.devices(second), [
    {
      id: 'd1',
      name: 'Television',
      entry: 'Made/TV',
      manufacturer: 'Made',
      model: 'TV',
      learned: false,
      source: 'made up',
    },
    {
      id: 'd2',
      name: 'Receiver',
      entry: 'Made/AVR',
      manufacturer: 'Made',
      model: 'AVR',
      learned: false,
      source: 'made up',
    },
  ]);
});

test('where a definition came from is kept as the device given says, written again by a refresh, and never guessed for a document without it', () => {
  // A definition of Logitech's archive says so in the document, and the list of devices answers it.
  const archived = {
    ...carried('Made/TV'),
    source: 'archive',
  };
  const add = (device: typeof archived): Recipe => recipe
    .addDevice(recipe.create(ONE), { name: 'Television', device })
    .document;
  const added = add(archived);
  assert.equal(added.devices[0]!.definition!.source, 'archive');
  assert.equal(recipe.devices(added)[0]!.source, 'archive');

  // A source inside the definition given is not the one kept: the device's own word for where it was fetched is.
  const disguised = {
    ...archived,
    definition: {
      ...archived.definition,
      source: 'learned',
    },
  };
  assert.equal(add(disguised).devices[0]!.definition!.source, 'archive');

  // Fetched again from another source, the definition is that source's now, and the document says so.
  const library = {
    ...carried('Made/TV'),
    source: 'library',
  };
  const refreshed = recipe.refreshDevice(added, 'd1', library).document;
  assert.equal(recipe.devices(refreshed)[0]!.source, 'library');

  // A device given without the source it came from is refused, with or without an empty one, rather than kept as not
  // known; the control is the same device with one, taken above.
  const { source: _source, ...unsourced } = archived;
  const empty = {
    ...archived,
    source: '',
  };
  for (const device of [unsourced, empty] as unknown as (typeof archived)[]) {
    const addedAgain = refused(() => add(device));
    const refreshedAgain = refused(() => recipe.refreshDevice(added, 'd1', device));

    assert.deepEqual(addedAgain, ['invalid', { kind: 'document' }]);
    assert.deepEqual(refreshedAgain, ['invalid', { kind: 'device', device: 'd1' }]);
  }
  // A document saved before the field existed opens and answers no source: absent is not known, and nothing fills it in.
  const before = JSON.parse(JSON.stringify(added)) as { devices: { definition: Json }[] };
  delete before.devices[0]!.definition['source'];
  const opened = recipe.open(before);
  assert.equal(opened.devices[0]!.definition!.source, undefined);
  assert.equal('source' in recipe.devices(opened)[0]!, false);
  assert.deepEqual(recipe.check(opened), recipe.check(added));
});

test('a device is refused under a name taken, with no name, with no definition, and as the seventeenth on a Harmony One', () => {
  const one = recipe.addDevice(recipe.create(ONE), { name: 'Television', device: carried('Made/TV') }).document;
  assert.deepEqual(refused(() => recipe.addDevice(one, { name: 'Television', device: carried('Made/AVR') })), ['invalid', { kind: 'document' }]);
  assert.deepEqual(refused(() => recipe.addDevice(one, { name: '  ', device: carried('Made/AVR') })), ['invalid', { kind: 'document' }]);
  const bare = { source: 'made up', entry: 'Made/AVR', protocols: [] } as unknown as ReturnType<typeof carried>;
  assert.deepEqual(refused(() => recipe.addDevice(one, { name: 'Receiver', device: bare })), ['invalid', { kind: 'document' }]);
  // The capability API states sixteen devices for a Harmony One, its family's: the sixteenth is taken and the
  // seventeenth refused.
  let full = recipe.create(ONE);
  for (let k = 1; k <= 16; k++) full = recipe.addDevice(full, { name: `Device ${k}`, device: carried(`Made/D${k}`) }).document;
  assert.equal(full.devices.length, 16);
  assert.deepEqual(refused(() => recipe.addDevice(full, { name: 'Device 17', device: carried('Made/D17') })), ['over-limit', { kind: 'document' }]);
});

test('an activity is added last by its devices\' ids, written under their names, and listed back by their ids', () => {
  const document = small();
  // Its whole map is written with it: the receiver's volume keys, by its role, and nothing elsewhere.
  assert.deepEqual(document.activities, [{
    id: 'a1', name: 'Watch TV', type: 'WatchTV',
    devices: [{ device: 'Television', input: 'HDMI 1', roles: ['Display'] }, { device: 'Receiver', roles: ['Volume'] }],
    keys: madeUpKeys('Receiver'),
  }]);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(document))), document);
  assert.deepEqual(recipe.activities(document), [{
    id: 'a1', name: 'Watch TV', type: 'WatchTV',
    devices: [{ device: 'd1', input: 'HDMI 1', roles: ['Display'] }, { device: 'd2', roles: ['Volume'] }],
    enabled: true, attention: [],
  }]);
  const two = recipe.addActivity(document, { name: 'Listen', type: 'ListenToMusic', devices: [{ device: 'd2', roles: ['Volume'] }] }).document;
  assert.deepEqual(two.activities.map((one) => [one.id, one.name]), [['a1', 'Watch TV'], ['a2', 'Listen']]);
});

test('an activity is refused with a device the document does not hold or names twice, a role no activity has, a name taken, and as the second taking part on a Harmony 350', () => {
  const document = small();
  const listen = { name: 'Listen', type: 'ListenToMusic' };
  assert.deepEqual(refused(() => recipe.addActivity(document, { ...listen, devices: [{ device: 'd9', roles: [] }] })), ['unknown', { kind: 'device', device: 'd9' }]);
  assert.deepEqual(refused(() => recipe.addActivity(document, { ...listen, devices: [{ device: 'd2', roles: [] }, { device: 'd2', roles: [] }] })),
    ['invalid', { kind: 'device', device: 'd2' }]);
  assert.deepEqual(refused(() => recipe.addActivity(document, { ...listen, devices: [{ device: 'd2', roles: ['Dancing' as 'Volume'] }] })),
    ['invalid', { kind: 'device', device: 'd2' }]);
  assert.deepEqual(refused(() => recipe.addActivity(document, { name: 'Watch TV', type: 'WatchTV', devices: [] })), ['invalid', { kind: 'document' }]);
  // A Harmony 350 holds one activity that takes part: the first is taken and a second using a device refused, while a
  // second with no device is taken, since it takes no part.
  const tv = recipe.addDevice(recipe.create({ name: 'Harmony 350' }), { name: 'Television', device: carried('Made/TV') }).document;
  const first = recipe.addActivity(tv, { name: 'Watch TV', type: 'WatchTV', devices: [{ device: 'd1', roles: [] }] }).document;
  assert.equal(first.activities.length, 1);
  assert.deepEqual(refused(() => recipe.addActivity(first, { ...listen, devices: [{ device: 'd1', roles: [] }] })), ['over-limit', { kind: 'document' }]);
  assert.equal(refused(() => recipe.addActivity(first, { ...listen, devices: [] })), undefined);
});

test('a key\'s choice is stated in its owner\'s map, replaced by the next, and given back by default, which leaves the document as it was', () => {
  const document = small();
  const key = { owner: { activity: 'a1' }, key: 'VolumeUp' } as const;
  const chosen = recipe.setKey(document, key, { device: 'd1', command: 'VolumeUp' }).document;
  // The activity's map and nothing else, the key where it stood: the choice names the device as the recipe does, by its name.
  type Keyed = { readonly key: string };
  const keyed = <T extends Keyed>(keys: readonly T[] | undefined, name: string): T[] => (keys ?? []).filter((one) => one.key === name);
  const others = <T extends Keyed>(keys: readonly T[] | undefined, ...names: string[]): T[] => (keys ?? []).filter((one) => !names.includes(one.key));
  assert.deepEqual(keyed(chosen.activities[0]!.keys, 'VolumeUp'), [{ key: 'VolumeUp', action: { device: 'Television', command: 'VolumeUp' } }]);
  assert.deepEqual(others(chosen.activities[0]!.keys, 'VolumeUp'), others(document.activities[0]!.keys, 'VolumeUp'));
  assert.deepEqual(chosen.activities[0]!.keys!.map((one) => one.key), document.activities[0]!.keys!.map((one) => one.key));
  assert.deepEqual(chosen.devices, document.devices);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(chosen))), chosen);
  // A second choice for the same key replaces the first, and one for another key stands beside it.
  const again = recipe.setKey(chosen, key, { nothing: true }).document;
  assert.deepEqual(keyed(again.activities[0]!.keys, 'VolumeUp'), [{ key: 'VolumeUp', action: { nothing: true } }]);
  const both = recipe.setKey(again, { owner: { activity: 'a1' }, key: 'VolumeDown' }, { device: 'd1', command: 'VolumeDown' }).document;
  assert.deepEqual(keyed(both.activities[0]!.keys, 'VolumeDown'), [{ key: 'VolumeDown', action: { device: 'Television', command: 'VolumeDown' } }]);
  assert.deepEqual(keyed(both.activities[0]!.keys, 'VolumeUp'), [{ key: 'VolumeUp', action: { nothing: true } }]);
  // Given back one at a time, each key does what the family works out again, so the document is the one before any choice.
  const back = recipe.setKey(recipe.setKey(both, key, 'default').document, { owner: { activity: 'a1' }, key: 'VolumeDown' }, 'default').document;
  assert.deepEqual(back, document);
  // A device's own map takes a command of another device: the receiver's volume on the television's volume key.
  const mode = recipe.setKey(document, { owner: { device: 'd1' }, key: 'VolumeUp' }, { device: 'd2', command: 'VolumeUp' }).document;
  assert.deepEqual(keyed(mode.devices[0]!.keys, 'VolumeUp'), [{ key: 'VolumeUp', action: { device: 'Receiver', command: 'VolumeUp' } }]);
  assert.deepEqual(mode.activities, document.activities);
});

test('a key\'s choice is refused for an owner, a device, a command or a sequence the document does not hold, and a held press as not on this model', () => {
  const document = small();
  const key = { owner: { activity: 'a1' }, key: 'VolumeUp' } as const;
  const place = { kind: 'key', ...key };
  assert.deepEqual(refused(() => recipe.setKey(document, { owner: { activity: 'a9' }, key: 'VolumeUp' }, { nothing: true })), ['unknown', { kind: 'activity', activity: 'a9' }]);
  assert.deepEqual(refused(() => recipe.setKey(document, { owner: { device: 'd9' }, key: 'VolumeUp' }, { nothing: true })), ['unknown', { kind: 'device', device: 'd9' }]);
  assert.deepEqual(refused(() => recipe.setKey(document, key, { device: 'd9', command: 'VolumeUp' })), ['unknown', { kind: 'device', device: 'd9' }]);
  assert.deepEqual(refused(() => recipe.setKey(document, key, { device: 'd1', command: 'Dance' })), ['unknown', { kind: 'command', device: 'd1', command: 'Dance' }]);
  assert.deepEqual(refused(() => recipe.setKey(document, { ...key, key: '' }, { nothing: true })), ['invalid', { ...place, key: '' }]);
  // A Harmony One has no long press and no double press, which its places say: not on this model, never not built.
  assert.deepEqual(refused(() => recipe.setKey(document, { ...key, press: 'held' }, { nothing: true })), ['not-on-this-model', { ...place, press: 'held' }]);
  assert.deepEqual(refused(() => recipe.setKey(document, { ...key, press: 'double' }, { nothing: true })), ['not-on-this-model', { ...place, press: 'double' }]);
  assert.deepEqual(refused(() => recipe.setKey(document, key, { sequence: 's1' })), ['unknown', { kind: 'sequence', sequence: 's1' }]);
  // A key the model's maps do not bind: the Harmony One's Activities key, which its drawing names and no map binds.
  assert.deepEqual(refused(() => recipe.setKey(document, { ...key, key: 'Activities' }, { nothing: true })), ['unknown', { ...place, key: 'Activities' }]);
  // A model whose builder takes a device's own key alone, the Harmony 350, whose activity has no map: a device's key is
  // written, a word of the family's builder and a command of another device of the document among them, and an
  // activity's refuses by name; a choice held is given back all the same.
  const other = recipe.open({ ...least(), model: { name: 'Harmony 350' }, devices: [{ name: 'Television', device: 'Sony/KDL-32W705B', keys: [{ key: 'VolumeUp', action: { nothing: true } }] }] });
  assert.deepEqual(recipe.setKey(other, { owner: { device: 'd1' }, key: 'Favorite5' }, { device: 'd1', command: 'Home' }).document.devices[0]!.keys,
    [{ key: 'VolumeUp', action: { nothing: true } }, { key: 'Favorite5', action: { device: 'Television', command: 'Home' } }]);
  assert.deepEqual(refused(() => recipe.setKey(other, { owner: { device: 'd1' }, key: 'Dance' }, { nothing: true })), ['unknown', { kind: 'key', owner: { device: 'd1' }, key: 'Dance' }]);
  assert.throws(() => recipe.setKey(other, { owner: { activity: 'a1' }, key: 'VolumeUp' }, { nothing: true }),
    (error: unknown) => error instanceof NotBuiltError && error.contract === 'recipe.setKey for the Harmony 350');
  // Given back, the key does what the family works out for it, which on these models is read off a build, and that
  // needs the device's definition: refused as the questions are without it.
  assert.throws(() => recipe.setKey(other, { owner: { device: 'd1' }, key: 'VolumeUp' }, 'default'),
    (error: unknown) => error instanceof RecipeError && /carries no definition/.test(error.message));
  // A device that carries no definition takes any command's name, since nothing here can say otherwise: the
  // build, which is given a catalogue, is where that one is refused.
  const bare = recipe.open({ ...least(), model: ONE });
  assert.deepEqual(recipe.setKey(bare, { owner: { device: 'd1' }, key: 'VolumeUp' }, { device: 'd1', command: 'Dance' }).document.devices[0]!.keys,
    [{ key: 'VolumeUp', action: { device: 'Television', command: 'Dance' } }]);
});

test('the keys of a document\'s model are its family\'s places as data, 44 on the Harmony One, the 37 a map binds each one setKey takes, 54 on the Harmony 350, and a model whose family states none answers not built', () => {
  const document = small();
  const places = recipe.keyNames(document);
  // Every key of a Harmony One by Logitech's word, in the family's order: the 37 keypad keys a map binds, by scan, then
  // the seven the configuration binds outside every map, each a short press alone, since the One has no long press.
  assert.equal(places.length, 44);
  assert.equal(new Set(places.map((one) => one.key)).size, 44);
  assert.deepEqual([places[0]!.key, places[12]!.key, places[36]!.key], ['Number4', 'Enter', 'Menu']);
  assert.deepEqual(places[0], { key: 'Number4', surface: 'keypad', presses: ['short'], boundBy: 'both', built: true });
  const bound = places.filter((one) => one.built);
  assert.equal(bound.length, 37);
  assert.ok(bound.every((one) => one.boundBy === 'both' && one.why === undefined && one.presses.join() === 'short'));
  // The seven no map binds, each with why, the three keypad keys and the four touch keys around the screen.
  const remote = places.filter((one) => !one.built);
  assert.deepEqual(remote.map((one) => [one.key, one.surface, one.boundBy]), [
    ['Activities', 'keypad', 'remote'], ['Off', 'keypad', 'remote'], ['Help', 'keypad', 'remote'],
    ['ScreenPrev', 'touch', 'remote'], ['ScreenNext', 'touch', 'remote'], ['SoftLeft', 'touch', 'remote'], ['SoftRight', 'touch', 'remote'],
  ]);
  assert.ok(remote.every((one) => typeof one.why === 'string' && one.why.length > 0));
  // Each built place is a key setKey takes, in an activity's map and in a device's own, and none is a number.
  for (const { key: name } of bound) {
    assert.deepEqual(recipe.setKey(document, { owner: { activity: 'a1' }, key: name }, { nothing: true }).document.activities[0]!.keys!.find((one) => one.key === name), { key: name, action: { nothing: true } });
    assert.deepEqual(recipe.setKey(document, { owner: { device: 'd1' }, key: name }, { nothing: true }).document.devices[0]!.keys!.find((one) => one.key === name), { key: name, action: { nothing: true } });
  }
  // The control: the places no map binds are listed, and setKey refuses each.
  for (const { key: name } of remote) {
    assert.deepEqual(refused(() => recipe.setKey(document, { owner: { activity: 'a1' }, key: name }, { nothing: true })), ['unknown', { kind: 'key', owner: { activity: 'a1' }, key: name }]);
  }
  // The answer is the caller's copy: changing it changes no later answer.
  places.pop();
  (places[0]!.presses as string[]).push('held');
  assert.equal(recipe.keyNames(document).length, 44);
  assert.deepEqual(recipe.keyNames(document)[0]!.presses, ['short']);
  // A model whose family has no maps answers from its build where the family states its keys, the Harmony 350's 54;
  // one whose family does neither yet answers not built, naming it, rather than answering that it has no keys; a
  // model no family serves answers not built too, the one answer every call gives it.
  assert.equal(recipe.keyNames(recipe.open({ ...least(), model: { name: 'Harmony 350' } })).length, 54);
  assert.throws(() => recipe.keyNames(recipe.open({ ...least(), model: { name: 'Harmony 885' } })),
    (error: unknown) => error instanceof NotBuiltError && error.contract === 'recipe.keyNames for the Harmony 885');
  assert.throws(() => recipe.keyNames(readRecipe({ ...least(), model: { name: 'Harmony 525' } })),
    (error: unknown) => error instanceof NotBuiltError && error.contract === 'recipe.keyNames for the Harmony 525');
});

test('the check lists every problem with its place and code, and a document without the fault lists none', () => {
  const clean = small();
  assert.deepEqual(recipe.check(clean), []);
  assert.deepEqual(recipe.unfilled(clean), []);
  const codes = (document: ReturnType<typeof small>): [string, string, unknown][] =>
    recipe.check(document).map((one) => [one.severity, one.code, one.place]);
  /** `clean` as JSON with one thing changed by hand, opened: the way a damaged file reaches the check. */
  const damaged = (change: (json: { devices: Json[]; activities: Json[] }) => void): ReturnType<typeof small> => {
    const json = JSON.parse(JSON.stringify(clean)) as { devices: Json[]; activities: Json[] };
    change(json);
    // A file damaged by hand records no highest ids, so an id written into it is not one past what it says was given.
    delete (json as Json)['highestIds'];
    return recipe.open(json);
  };
  // An activity using a device the document does not hold.
  assert.deepEqual(codes(damaged((json) => { (json.activities[0]!['devices'] as Json[])[1]!['device'] = 'Amplifier'; })),
    [['error', 'unknown-device', { kind: 'activity', activity: 'a1' }]]);
  // An input the device does not have, where its definition says which it has.
  assert.deepEqual(codes(damaged((json) => { (json.activities[0]!['devices'] as Json[])[0]!['input'] = 'HDMI 9'; })),
    [['error', 'unknown-input', { kind: 'activity-device', activity: 'a1', device: 'd1' }]]);
  // A key given a command its device does not have, a device that is not there and a held press; and a sequence of the
  // activity's own, shown on its screen, which the Harmony One's build puts on a key, so the check lists nothing
  // there. A key running a sequence the activity does not name is refused by the reader itself, so it never reaches
  // the check.
  assert.throws(() => damaged((json) => { json.activities[0]!['keys'] = [{ key: 'Rewind', action: { sequence: 'Movie night' } }]; }),
    (error: unknown) => error instanceof RecipeError && /Rewind key runs the sequence Movie night, which is not one of the activity's/.test(error.message));
  assert.deepEqual(codes(damaged((json) => {
    json.activities[0]!['sequences'] = [{ name: 'Movie night', steps: [{ device: 'Television', command: 'VolumeUp' }] }];
    json.activities[0]!['screen'] = [{ sequence: 'Movie night' }];
    json.activities[0]!['keys'] = [
      { key: 'VolumeUp', action: { device: 'Television', command: 'Dance' } },
      { key: 'VolumeDown', action: { device: 'Amplifier', command: 'VolumeUp' } },
      { key: 'VolumeMute', press: 'held', action: { nothing: true } },
      { key: 'Rewind', action: { sequence: 'Movie night' } },
    ];
  })), [
    ['error', 'unknown-command', { kind: 'key', owner: { activity: 'a1' }, key: 'VolumeUp' }],
    ['error', 'unknown-device', { kind: 'key', owner: { activity: 'a1' }, key: 'VolumeDown' }],
    ['error', 'not-on-this-model', { kind: 'key', owner: { activity: 'a1' }, key: 'VolumeMute', press: 'held' }],
  ]);
  // The same in a device's own map.
  assert.deepEqual(codes(damaged((json) => { json.devices[1]!['keys'] = [{ key: 'VolumeUp', action: { device: 'Television', command: 'Dance' } }]; })),
    [['error', 'unknown-command', { kind: 'key', owner: { device: 'd2' }, key: 'VolumeUp' }]]);
  // A key the model's maps do not bind: the Harmony One's Activities key in a device's own map; in an activity's a word
  // the Harmony One has no key of and the Harmony Touch has, its Favorites, which is not on this model; and a word no
  // model has, which is unknown.
  assert.deepEqual(codes(damaged((json) => {
    json.devices[0]!['keys'] = [{ key: 'Activities', action: { nothing: true } }];
    json.activities[0]!['keys'] = [{ key: 'Favorites', action: { nothing: true } }, { key: 'Teleport', action: { nothing: true } }];
  })), [
    ['error', 'unknown-key', { kind: 'key', owner: { device: 'd1' }, key: 'Activities' }],
    ['error', 'not-on-this-model', { kind: 'key', owner: { activity: 'a1' }, key: 'Favorites' }],
    ['error', 'unknown-key', { kind: 'key', owner: { activity: 'a1' }, key: 'Teleport' }],
  ]);
  // A key's choice on a Harmony 650, judged by its own family's places: a short press of a keypad key its maps bind
  // lists nothing, a held press is not on this model, since its places have the short press alone, and a key beside
  // the screen, which no map of it binds, is unknown; the control, the same file without a choice, lists nothing. The
  // device is called TV here, since a Harmony 650's corner does not hold Television, which the check would list as well.
  const onA650 = (keys?: Json): [string, string, unknown][] => codes(recipe.open({
    model: { name: 'Harmony 650' },
    devices: [{ name: 'TV', device: 'Made/TV', definition: carried('Made/TV').definition, ...(keys === undefined ? {} : { keys: [{ ...keys, action: { nothing: true } }] }) }],
    activities: [],
  }));
  assert.deepEqual(onA650({ key: 'VolumeUp' }), []);
  assert.deepEqual(onA650({ key: 'VolumeUp', press: 'held' }), [['error', 'not-on-this-model', { kind: 'key', owner: { device: 'd1' }, key: 'VolumeUp', press: 'held' }]]);
  assert.deepEqual(onA650({ key: 'ScreenUpperLeft' }), [['error', 'unknown-key', { kind: 'key', owner: { device: 'd1' }, key: 'ScreenUpperLeft' }]]);
  assert.deepEqual(onA650(), []);
  // Two devices and two activities under one name: the later one of each is the problem.
  // The keys naming the receiver are taken out with it, since a key naming a device no longer there is a problem of its own.
  assert.deepEqual(codes(damaged((json) => { json.devices[1]!['name'] = 'Television'; delete json.devices[1]!['keys']; delete json.activities[0]!['keys']; (json.activities[0]!['devices'] as Json[])[1]!['device'] = 'Television'; json.activities[0]!['devices'] = [(json.activities[0]!['devices'] as Json[])[0]]; })),
    [['error', 'name-taken', { kind: 'device', device: 'd2' }]]);
  assert.deepEqual(codes(damaged((json) => { json.activities.push({ ...json.activities[0]!, id: 'a2' }); })),
    [['error', 'name-taken', { kind: 'activity', activity: 'a2' }]]);
  // A device with no definition is a note, and an activity with no device is what is not filled in yet.
  assert.deepEqual(codes(damaged((json) => { delete json.devices[1]!['definition']; })),
    [['note', 'no-definition', { kind: 'device', device: 'd2' }]]);
  const empty = damaged((json) => { json.activities[0]!['devices'] = []; });
  assert.deepEqual(codes(empty), [['note', 'unfinished', { kind: 'activity', activity: 'a1' }]]);
  assert.deepEqual(recipe.unfilled(empty), [{ kind: 'activity', activity: 'a1' }]);
  // More devices than the model holds, in a file that did not come through the toolkit's own changes: a Harmony One
  // holds the 16 its firmware tells apart.
  const many = damaged((json) => {
    for (let k = 3; k <= 17; k++) json.devices.push({ ...json.devices[0]!, id: `d${k}`, name: `Device ${k}` });
  });
  assert.deepEqual(codes(many), [['error', 'over-limit', { kind: 'document' }]]);
  // Every message is a sentence naming what it concerns, which the codes alone do not show.
  assert.match(recipe.check(many)[0]!.message, /^a Harmony One holds 16 devices, and the document holds 17$/);
});

test('every setup file of ours opens and checks: no error but the Harmony 300 and 350\'s missing device keys, a note for each device that carries no definition, and the Touch\'s fuller setup\'s note that it marks no activity to show the favourites', () => {
  const setups = new URL('../../../remote/setups/', import.meta.url);
  const counts: Record<string, [number, number]> = {};
  // The Harmony Touch's test setup there is the earlier form with the Touch's own block, kept as the input of the bench
  // runs built from it; it is refused, naming the converter, and its document of version 2 is the reference.
  const earlier = 'touch-test.json';
  assert.throws(() => recipe.open(JSON.parse(readFileSync(new URL(earlier, setups), 'utf8'))), /the earlier form .*describeTouchDocument/);
  for (const file of readdirSync(setups).filter((one) => one.endsWith('.json') && one !== earlier).sort()) {
    const document = recipe.open(JSON.parse(readFileSync(new URL(file, setups), 'utf8')));
    const problems = recipe.check(document);
    // The Harmony 300's and 350's setups state no device key, which a build from the file alone needs for every
    // device, since the bench scripts give the keys beside the file; so the build refuses each and the check lists each
    // as the build refuses it.
    const unkeyed = file === 'h300-test.json' || file === 'h350-test.json'
      ? document.devices.map((device) => `device ${device.name} states no device key, which the Harmony 300 and 350 need for every device`)
      : [];
    assert.deepEqual(problems.filter((one) => one.severity === 'error').map((one) => one.message), unkeyed, file);
    // The Harmony Touch's fuller setup is the scripted half of an account whose favourites were set up by hand in
    // Logitech's client, so it marks no activity to show them though Switch Box changes channels with the KPN, and the
    // check says so in a note.
    const unmarked = file === 'touch-full.json'
      ? ['no activity shows the favourite channels, though the activity Switch Box changes channels with KPN: mark the activity that should show them']
      : [];
    assert.deepEqual(problems.filter((one) => one.code === 'unfinished').map((one) => one.message), unmarked, file);
    assert.deepEqual([...new Set(problems.map((one) => one.code))].filter((code) => !['no-definition', 'invalid', 'unfinished'].includes(code)), [], file);
    counts[file] = [document.devices.length, problems.length];
  }
  // Devices and problems per file: no setup of ours carries a definition, so each device is one note, and on the
  // Harmony 300 and 350 one error too, and on the Touch's fuller setup the note of its favourites.
  assert.deepEqual(counts, {
    'h300-test.json': [4, 8], 'h350-test.json': [8, 16], 'h650-options.json': [7, 7], 'h650-start.json': [7, 7],
    'h650-test.json': [7, 7], 'one-test.json': [7, 7], 'touch-full.json': [7, 8],
  });
});

/**
 * A document in which the television is named everywhere a recipe can name a device: in two activities, in keys
 * of an activity and of another device's own map, as an item of a screen and in the steps of two of the activity's own
 * sequences, which its screen shows, and in the favourites. Opened from plain data, since the toolkit sets no screen,
 * and no favourites on a Harmony One.
 */
function everywhere(): ReturnType<typeof recipe.open> {
  return recipe.open({
    version: 2,
    model: ONE,
    devices: [
      { name: 'Television', device: 'Made/TV', poweredOnBetweenActivities: true, key: { place: 0 } },
      { name: 'Receiver', device: 'Made/AVR', keys: [{ key: 'VolumeUp', action: { device: 'Television', command: 'VolumeUp' } }] },
    ],
    activities: [
      {
        name: 'Watch TV', type: 'WatchTV',
        devices: [{ device: 'Television', input: 'HDMI 1', roles: ['Display'] }, { device: 'Receiver', roles: ['Volume'] }],
        screen: [
          { device: 'Television', command: 'Sleep' },
          { device: 'Receiver', command: 'Dolby' },
          { sequence: 'Both' },
          { sequence: 'Alone' },
        ],
        keys: [
          { key: 'VolumeUp', action: { device: 'Television', command: 'VolumeUp' } },
          { key: 'VolumeDown', action: { device: 'Receiver', command: 'VolumeDown' } },
        ],
        sequences: [
          { name: 'Both', steps: [{ device: 'Television', command: 'Sleep' }, { pause: 5 }, { device: 'Receiver', command: 'Dolby' }] },
          { name: 'Alone', steps: [{ device: 'Television', command: 'Sleep' }, { pause: 5 }] },
        ],
      },
      { name: 'Listen', type: 'ListenToMusic', devices: [{ device: 'Receiver', roles: ['Volume'] }] },
    ],
    favourites: [{ device: 'Television', channels: ['1', '02'] }],
  });
}

/** How often a name stands as a value anywhere in a document, counted over its JSON. */
const mentions = (document: unknown, name: string): number => JSON.stringify(document).split(JSON.stringify(name)).length - 1;

test('a device\'s new name follows it everywhere the document names it, and its device key and staying on are set and given back', () => {
  const document = everywhere();
  // The control for the count: the old name stands in eight places and the new one in none.
  assert.equal(mentions(document, 'Television'), 8);
  assert.equal(mentions(document, 'Screen'), 0);
  const change = recipe.setDevice(document, 'd1', { name: 'Screen' });
  assert.deepEqual(change.effects, []);
  const renamed = change.document;
  assert.equal(mentions(renamed, 'Television'), 0);
  assert.equal(mentions(renamed, 'Screen'), 8);
  // Nothing but the name moved: put back, the document is the one before.
  assert.deepEqual(recipe.setDevice(renamed, 'd1', { name: 'Television' }).document, document);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(renamed))), renamed);
  assert.equal(mentions(document, 'Television'), 8, 'the document given was changed');
  // The device key and staying on: set, and given back with no empty field left behind. A device key is a Harmony 300's
  // and 350's alone, so it is set on the same document for a Harmony 350; on the One it is not on this model.
  const bare = recipe.setDevice(document, 'd1', { keptOnBetweenActivities: false, deviceKey: 'none' }).document;
  assert.deepEqual(bare.devices[0], { id: 'd1', name: 'Television', device: 'Made/TV' });
  const again = recipe.setDevice({ ...bare, model: { name: 'Harmony 350' } }, 'd1', { keptOnBetweenActivities: true, deviceKey: { place: 0 } }).document;
  assert.deepEqual(again, { ...document, model: { name: 'Harmony 350' } });
  assert.deepEqual(refused(() => recipe.setDevice(bare, 'd1', { deviceKey: { place: 0 } })), ['not-on-this-model', { kind: 'device', device: 'd1' }]);
  // A change that states nothing changes nothing.
  assert.deepEqual(recipe.setDevice(document, 'd1', {}).document, document);
});

test('a device\'s change is refused for a device the document does not hold, a name taken or empty, and a device key at no place', () => {
  const document = everywhere();
  assert.deepEqual(refused(() => recipe.setDevice(document, 'd9', { name: 'Screen' })), ['unknown', { kind: 'device', device: 'd9' }]);
  assert.deepEqual(refused(() => recipe.setDevice(document, 'd1', { name: 'Receiver' })), ['invalid', { kind: 'device', device: 'd1' }]);
  assert.deepEqual(refused(() => recipe.setDevice({ ...document, model: { name: 'Harmony 350' } }, 'd1', { deviceKey: { place: -1 } })), ['invalid', { kind: 'device', device: 'd1' }]);
  assert.ok(refused(() => recipe.setDevice(document, 'd1', { name: '  ' })) !== undefined);
  // Its own name again is no name taken.
  assert.deepEqual(recipe.setDevice(document, 'd1', { name: 'Television' }).document, document);
});

test('a device\'s inputs are the person\'s over the definition\'s, member by member: answered, held to its commands, given back, and kept through a refresh', () => {
  const document = small();
  const hdmi2 = {
    name: 'HDMI 2',
    commands: [{ kind: 'send', command: 'VolumeUp' }],
  } as const;
  const inputsOf = (d: Recipe): unknown => d.devices[0]!.inputs;
  const unknownInputs = (d: Recipe): unknown[] => recipe
    .check(d)
    .filter((one) => one.code === 'unknown-input')
    .map((one) => one.place);

  // The control: the definition's one input, before anything is stated.
  assert.deepEqual(recipe.inputs(document, 'd1'), ['HDMI 1']);

  const change = recipe.setDevice(document, 'd1', {
    inputs: {
      list: [hdmi2],
      canSkip: true,
    },
  });
  assert.deepEqual(inputsOf(change.document), { list: [hdmi2], canSkip: true });
  assert.deepEqual(recipe.inputs(change.document, 'd1'), ['HDMI 2']);

  // Watch TV switches the television to HDMI 1, which it no longer has: one effect at that choice, and the check lists
  // the same place; the definition is untouched.
  const missing = {
    kind: 'activity-device',
    activity: 'a1',
    device: 'd1',
  };
  const effects = change.effects.map((one) => [one.place, one.effect]);
  assert.deepEqual(effects, [[missing, 'missing']]);
  assert.deepEqual(unknownInputs(change.document), [missing]);
  assert.deepEqual(change.document.devices[0]!.definition, document.devices[0]!.definition);

  // A member given back keeps the other; the whole given back is the document before, and reports nothing.
  const skipBack = recipe.setDevice(change.document, 'd1', { inputs: { canSkip: 'default' } });
  assert.deepEqual(inputsOf(skipBack.document), { list: [hdmi2] });
  const back = recipe.setDevice(change.document, 'd1', { inputs: 'default' });
  assert.deepEqual([back.document, back.effects], [document, []]);

  // A list that keeps the input chosen reports nothing; a step naming a command the device lacks is refused where named.
  const keeping = recipe.setDevice(document, 'd1', {
    inputs: { list: [{ name: 'HDMI 1' }, { name: 'TV' }] },
  });
  assert.deepEqual(keeping.effects, []);
  const dance = refused(() => recipe.setDevice(document, 'd1', {
    inputs: { next: [{ kind: 'send', command: 'Dance' }] },
  }));
  assert.deepEqual(dance, ['unknown', { kind: 'command', device: 'd1', command: 'Dance' }]);
  const twice = refused(() => recipe.setDevice(document, 'd1', {
    inputs: { list: [{ name: 'TV' }, { name: 'TV' }] },
  }));
  assert.deepEqual(twice, ['invalid', { kind: 'device', device: 'd1' }]);

  // Fetched again, the definition is replaced and the person's inputs stay, as their timing does.
  const refreshed = recipe.refreshDevice(change.document, 'd1', carried('Made/TV'));
  assert.deepEqual(inputsOf(refreshed.document), inputsOf(change.document));
  assert.deepEqual(recipe.inputs(refreshed.document, 'd1'), ['HDMI 2']);

  // A device carrying no definition answers the person's list, which is then the whole answer.
  const bare = recipe.open({
    ...least(),
    version: 2,
    devices: [{
      name: 'Television',
      device: 'Sony/KDL-32W705B',
      inputs: { list: [{ name: 'AV' }] },
    }],
  });
  assert.deepEqual(recipe.inputs(bare, 'd1'), ['AV']);
});

test('a device\'s states are stated whole by name, given back, held to its commands, and a value no state offers is listed by the check where an input or a state sets it', () => {

  const document = small();
  const screen = {
    values: [
      { name: 'Aerial', select: [{ setType: 2, steps: [{ kind: 'send', command: 'VolumeUp' }] }] },
      { name: 'Box', select: [{ setType: 2, steps: [{ kind: 'send', command: 'InputHdmi1' }] }] },
    ],
  } as const;
  const unknownStates = (d: Recipe): string[] => recipe
    .check(d)
    .filter((one) => one.code === 'unknown-state')
    .map((one) => one.message);

  // Stated whole and given back by name, the whole given back the document before.
  const stated = recipe.setDevice(document, 'd1', { states: { Screen: screen } });
  assert.deepEqual(stated.document.devices[0]!.states, { Screen: screen });
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(stated.document))), stated.document);
  assert.deepEqual(recipe.setDevice(stated.document, 'd1', { states: { Screen: 'default' } }).document, document);
  assert.deepEqual(recipe.setDevice(stated.document, 'd1', { states: 'default' }).document, document);

  // A step naming a command the device lacks is refused where named, as an input's is.
  const dance = refused(() => recipe.setDevice(document, 'd1', {
    states: { Screen: { values: [{ name: 'Aerial', select: [{ setType: 1, steps: [{ kind: 'send', command: 'Dance' }] }] }] } },
  }));
  assert.deepEqual(dance, ['unknown', { kind: 'command', device: 'd1', command: 'Dance' }]);

  // An input setting a value the state offers is nothing to list; the control: one it does not offer, and one of a state
  // the device keeps none of, each listed at the device in words.
  const onScreen = (value: string, state = 'Screen') => recipe.setDevice(stated.document, 'd1', {
    inputs: { list: [{ name: 'HDMI 1', commands: [{ kind: 'state', state, value }] }] },
  }).document;
  assert.deepEqual(unknownStates(onScreen('Box')), []);
  assert.deepEqual(unknownStates(onScreen('Game')), [
    'Television\'s input HDMI 1 sets Screen to Game, which no value of its state Screen is',
  ]);
  assert.deepEqual(unknownStates(onScreen('Box', 'Picture')), [
    'Television\'s input HDMI 1 sets Picture to Box, and Television keeps no state Picture',
  ]);
  assert.deepEqual(
    recipe.check(onScreen('Game')).filter((one) => one.code === 'unknown-state').map((one) => [one.severity, one.place]),
    [['error', { kind: 'device', device: 'd1' }]],
  );

  // A state setting another to a value it does not offer is listed too, from the state's own steps.
  const chained = recipe.setDevice(stated.document, 'd1', {
    states: { Sound: { values: [{ name: 'Loud', select: [{ setType: 1, steps: [{ kind: 'state', state: 'Screen', value: 'Off' }] }] }] } },
  }).document;
  assert.deepEqual(unknownStates(chained), [
    'Television\'s state Sound value Loud sets Screen to Off, which no value of its state Screen is',
  ]);

  // A command taken away goes from the steps of a stated state, which stays whole.
  const away = recipe.setDeviceCommand(stated.document, 'd1', 'VolumeUp', 'removed').document;
  assert.deepEqual(away.devices[0]!.states?.['Screen']?.values.map((one) => one.select?.[0]?.steps), [[], [{ kind: 'send', command: 'InputHdmi1' }]]);

});

test('a definition fetched again without an input an activity chose reports it missing, as the check lists it, and the same definition reports nothing', () => {
  const document = small();
  const fewer = carried('Made/TV');
  const record = {
    ...fewer.definition.record,
    inputs: {
      type: 0,
      list: [{ name: 'HDMI 2', commands: ['InputHdmi1'] }],
    },
  };
  const lacking = {
    ...fewer,
    definition: {
      ...fewer.definition,
      record,
    },
  };
  const change = recipe.refreshDevice(document, 'd1', lacking);
  const missing = {
    kind: 'activity-device',
    activity: 'a1',
    device: 'd1',
  };
  const unknownInputs = recipe
    .check(change.document)
    .filter((one) => one.code === 'unknown-input')
    .map((one) => one.place);

  assert.deepEqual(change.effects.map((one) => [one.place, one.effect]), [[missing, 'missing']]);
  assert.deepEqual(unknownInputs, [missing]);

  // The control: the definition it carried, fetched again, reports nothing.
  assert.deepEqual(recipe.refreshDevice(document, 'd1', carried('Made/TV')).effects, []);

  // And a person's list that holds the input stands over a definition that lacks it: nothing is missing.
  const stated = recipe.setDevice(document, 'd1', { inputs: { list: [{ name: 'HDMI 1' }] } }).document;
  assert.deepEqual(recipe.refreshDevice(stated, 'd1', lacking).effects, []);
});

test('an activity\'s name, kind and devices are changed, the devices whole and in the order given, and the rest of it stays', () => {
  const document = everywhere();
  const change = recipe.setActivity(document, 'a1', {
    name: 'Television', type: 'WatchDvd', devices: [{ device: 'd2', roles: ['Volume'] }, { device: 'd1', roles: ['Display', 'ChannelChanging'] }],
  });
  assert.deepEqual(change.effects, []);
  const changed = change.document.activities[0]!;
  assert.deepEqual([changed.id, changed.name, changed.type], ['a1', 'Television', 'WatchDvd']);
  assert.deepEqual(changed.devices, [{ device: 'Receiver', roles: ['Volume'] }, { device: 'Television', roles: ['Display', 'ChannelChanging'] }]);
  // Its screen and its keys are not the change's to touch, and neither is the other activity.
  assert.deepEqual(changed.screen, document.activities[0]!.screen);
  assert.deepEqual(changed.keys, document.activities[0]!.keys);
  assert.deepEqual(change.document.activities[1], document.activities[1]);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(change.document))), change.document);
  assert.deepEqual(recipe.setActivity(document, 'a1', {}).document, document);
});

test('an activity\'s change is refused for an activity or a device the document does not hold, a name taken, a device twice and a role no activity has; an activity key is not on a Harmony One', () => {
  const document = everywhere();
  assert.deepEqual(refused(() => recipe.setActivity(document, 'a9', { name: 'Films' })), ['unknown', { kind: 'activity', activity: 'a9' }]);
  assert.deepEqual(refused(() => recipe.setActivity(document, 'a1', { name: 'Listen' })), ['invalid', { kind: 'activity', activity: 'a1' }]);
  assert.deepEqual(refused(() => recipe.setActivity(document, 'a1', { type: '' })), ['invalid', { kind: 'activity', activity: 'a1' }]);
  assert.deepEqual(refused(() => recipe.setActivity(document, 'a1', { devices: [{ device: 'd9', roles: [] }] })), ['unknown', { kind: 'device', device: 'd9' }]);
  assert.deepEqual(refused(() => recipe.setActivity(document, 'a1', { devices: [{ device: 'd2', roles: [] }, { device: 'd2', roles: [] }] })),
    ['invalid', { kind: 'device', device: 'd2' }]);
  assert.deepEqual(refused(() => recipe.setActivity(document, 'a1', { devices: [{ device: 'd2', roles: ['Dancing' as 'Volume'] }] })),
    ['invalid', { kind: 'device', device: 'd2' }]);
  // The One has no activity keys, so no key is chosen for an activity on it, a place or none alike: not on this model,
  // which `activitykey.test.ts` holds beside the models that have them.
  for (const activityKey of [0, 'none'] as const) {
    assert.deepEqual(refused(() => recipe.setActivity(document, 'a1', { activityKey })), ['not-on-this-model', { kind: 'activity', activity: 'a1' }]);
  }
});

test('a language is stated as a code, held to the list the model\'s capabilities state by the change and the check alike, and English stated builds as English left out', () => {

  const document = small();
  const whole = { kind: 'document' };

  // English and Dutch are the languages a Harmony One's document states, and stating one or giving it back writes the field.
  assert.deepEqual(capabilitiesOf('harmony-one')!.properties.languages, ['en', 'nl']);
  const english = recipe.setLanguage(document, 'en').document;
  assert.equal(english.language, 'en');
  assert.ok(!('language' in recipe.setLanguage(english, 'default').document));
  assert.deepEqual({ ...english, language: undefined }, { ...document, language: undefined });

  // A code the model does not list, and what is no code of two lower case letters. Every word a Harmony One shows comes
  // from its configuration, so a language with no words file of the family's is not built rather than not on the model.
  assert.equal(recipe.setLanguage(document, 'nl').document.language, 'nl');
  assert.throws(() => recipe.setLanguage(document, 'fr'), NotBuiltError);
  for (const wrong of ['EN', 'english', 'e', '']) assert.deepEqual(refused(() => recipe.setLanguage(document, wrong)), ['invalid', whole], wrong);

  // A remote with no screen shows no fixed words: its capabilities list no language, and it takes none.
  assert.equal(capabilitiesOf('harmony-350')!.properties.languages, undefined);
  assert.deepEqual(refused(() => recipe.setLanguage(recipe.create({ name: 'Harmony 350' }), 'en')), ['not-on-this-model', whole]);

  // The check says of a document what the change says: a language off the list is an error at the document, with the
  // list in the sentence, and English is none. The reader takes any code of the form and refuses another form.
  const languageProblems = (checked: Recipe) => recipe.check(checked).filter((one) => /language/.test(one.message));
  const dutch = recipe.open({ ...JSON.parse(JSON.stringify(document)), language: 'nl' });
  const french = recipe.open({ ...JSON.parse(JSON.stringify(document)), language: 'fr' });

  assert.deepEqual(languageProblems(english), []);
  assert.deepEqual(languageProblems(dutch), []);
  assert.deepEqual(
    languageProblems(french).map((one) => [one.severity, one.code, one.place, one.message]).slice(0, 1),
    [['error', 'not-built', whole, 'a Harmony One\'s build has no words in the language fr yet: the languages a document states are en, nl']],
  );
  assert.throws(() => recipe.open({ ...JSON.parse(JSON.stringify(document)), language: 'Dutch' }), /the language is not a code of two lower case letters/);

  // Giving the choice back is judged by nothing, so the document is put right.
  assert.deepEqual(languageProblems(recipe.setLanguage(french, 'default').document), []);

});

test('an activity\'s own icon is stated by name and given back with none, and the check holds the name to the icon set', () => {

  const document = everywhere();
  const id = document.activities[0]!.id!;

  const given = recipe.setActivity(document, id, { icon: 'television-play' }).document;
  assert.equal(given.activities[0]!.icon, 'television-play');

  // Every other member stays as it was, and none gives the type's icon back by leaving the field out.
  assert.deepEqual({ ...given.activities[0]!, icon: undefined }, { ...document.activities[0]!, icon: undefined });
  const back = recipe.setActivity(given, id, { icon: 'none' }).document;
  assert.ok(!('icon' in back.activities[0]!));

  assert.throws(() => recipe.setActivity(document, id, { icon: '' }), /icon/);

  // With the icon list supplied, as this file's import of the Node entry does: a name of the set passes and a name
  // outside it is an error at the activity. The control is the same check with the right name.
  const unknown = (checked: Recipe) => recipe.check(checked).filter((one) => one.code === 'unknown-icon');
  const wrong = recipe.setActivity(document, id, { icon: 'no-such-icon-of-ours' }).document;

  assert.deepEqual(unknown(given), []);
  assert.deepEqual(unknown(wrong).map((one) => [one.severity, one.place]), [['error', { kind: 'activity', activity: id }]]);
  assert.match(unknown(wrong)[0]!.message, /icon no-such-icon-of-ours is no icon of Material Design Icons$/);
  assert.deepEqual(recipe.check(wrong).filter((one) => one.code === 'icons-not-judged'), []);

});

test('what uses a device is every place that names it, and removing it settles exactly those places, each as an effect', () => {
  const document = everywhere();
  const places = recipe.uses(document, { device: 'd1' });
  assert.deepEqual(places, [
    { kind: 'key', owner: { device: 'd2' }, key: 'VolumeUp' },
    { kind: 'activity-device', activity: 'a1', device: 'd1' },
    // The television's role there, the picture, which the receiver that stays does not have.
    { kind: 'role', activity: 'a1', role: 'Display' },
    { kind: 'screen-item', owner: { activity: 'a1' }, item: 0 },
    // The two sequences that send to it: Both keeps the receiver's step, Alone sent to the television alone and goes,
    // and with it the screen entry that ran it.
    { kind: 'sequence', sequence: 's1' },
    { kind: 'sequence', sequence: 's2' },
    { kind: 'screen-item', owner: { activity: 'a1' }, item: 3 },
    { kind: 'key', owner: { activity: 'a1' }, key: 'VolumeUp' },
    { kind: 'favourite', device: 'd1', favourite: 0 },
    // Last, the activity that used it, marked as needing attention: what its keys do now cannot be known
    // here, since no device carries a definition and no archive is given, so the mark names no key and says why.
    { kind: 'attention', activity: 'a1' },
  ]);
  const change = recipe.remove(document, { device: 'd1' });
  // The effects are the same places, in the same order, and what happened to each.
  assert.deepEqual(change.effects.map((one) => one.place), places);
  // A key that sent its command stays in its map, doing nothing, so it is changed rather than removed.
  assert.deepEqual(change.effects.map((one) => one.effect), ['changed', 'changed', 'changed', 'removed', 'changed', 'removed', 'removed', 'changed', 'removed', 'changed']);
  // Each names the television, but the entry that ran the sequence gone with it, which names the sequence.
  for (const one of change.effects.filter((each) => each.place.kind !== 'screen-item' || each.place.item !== 3)) assert.match(one.message, /Television/);
  assert.equal(change.effects[6]!.message, 'activity Watch TV\'s screen entry 4, which runs Alone, goes with that sequence');
  assert.deepEqual(change.document.activities[0]!.attention, [{
    happened: 'device-removed', device: 'Television',
    message: 'Television was removed, and what the activity\'s keys do now is not known, since the document carries no definition, and no archive was given',
  }]);
  // Nothing names it any more but the mark, which records it by name on purpose, and what named only the receiver is
  // as it was.
  assert.equal(mentions(change.document, 'Television'), 1);
  assert.equal(mentions({ ...change.document, activities: change.document.activities.map(({ attention: _, ...rest }) => rest) }, 'Television'), 0);
  assert.deepEqual(change.document.devices, [{ id: 'd2', name: 'Receiver', device: 'Made/AVR', keys: [{ key: 'VolumeUp', action: { nothing: true } }] }]);
  assert.deepEqual(change.document.activities[0], {
    id: 'a1', name: 'Watch TV', type: 'WatchTV', devices: [{ device: 'Receiver', roles: ['Volume'] }],
    // The sequence with a step of the receiver's keeps it and its pause; the one left with a pause alone is gone, and
    // so is its entry.
    screen: [{ device: 'Receiver', command: 'Dolby' }, { sequence: 'Both' }],
    keys: [{ key: 'VolumeUp', action: { nothing: true } }, { key: 'VolumeDown', action: { device: 'Receiver', command: 'VolumeDown' } }],
    sequences: [{ id: 's1', name: 'Both', steps: [{ pause: 5 }, { device: 'Receiver', command: 'Dolby' }] }],
    attention: change.document.activities[0]!.attention,
  });
  assert.deepEqual(change.document.activities[1], document.activities[1]);
  assert.equal('favourites' in change.document, false);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(change.document))), change.document);
  assert.equal(document.devices.length, 2, 'the document given was changed');
  // The ids that are left keep their own, and the next device takes the number after the highest left.
  assert.equal(recipe.addDevice(change.document, { name: 'Player', device: carried('Made/BD') }).document.devices[1]!.id, 'd3');
  // A device nothing names goes with no effect.
  const unused = recipe.addDevice(document, { name: 'Player', device: carried('Made/BD') }).document;
  assert.deepEqual(recipe.uses(unused, { device: 'd3' }), []);
  const without = recipe.remove(unused, { device: 'd3' });
  assert.deepEqual(without.effects, []);
  // The protocol definition that came with it goes with it, so the document is the one before it was added, but for
  // the highest device id given, which it keeps: d3 is not given again, and the next device added is d4.
  assert.deepEqual(unused.protocols, [SONY]);
  assert.deepEqual(without.document, { ...document, highestIds: { device: 3 } });
  assert.equal(recipe.addDevice(without.document, { name: 'Player', device: carried('Made/BD') }).document.devices[2]!.id, 'd4');
  // The control: the same addition on the document before d3 was given takes d3.
  assert.equal(recipe.addDevice(document, { name: 'Player', device: carried('Made/BD') }).document.devices[2]!.id, 'd3');
  // A definition a device that stays is written in stays, and goes with the last device written in it.
  const one = recipe.remove(small(), { device: 'd1' }).document;
  assert.deepEqual(one.protocols, [SONY]);
  assert.equal('protocols' in recipe.remove(one, { device: 'd2' }).document, false);
  // One the document held for no device of its own is left alone.
  const held = recipe.open({ ...least(), protocols: [{ name: 'Sony 12 Bit' }] });
  assert.deepEqual(recipe.remove(held, { device: 'd1' }).document.protocols, [{ name: 'Sony 12 Bit' }]);
});

test('an activity is removed with no effect, since nothing names one, and a removal is refused for what the document does not hold', () => {
  const document = everywhere();
  assert.deepEqual(recipe.uses(document, { activity: 'a1' }), []);
  const change = recipe.remove(document, { activity: 'a1' });
  assert.deepEqual(change.effects, []);
  // The activity's sequences go with it, and the document keeps the highest sequence id given, so none is given again.
  assert.deepEqual(change.document, { ...document, activities: [document.activities[1]], highestIds: { sequence: 2 } });
  assert.deepEqual(refused(() => recipe.remove(document, { device: 'd9' })), ['unknown', { kind: 'device', device: 'd9' }]);
  assert.deepEqual(refused(() => recipe.remove(document, { activity: 'a9' })), ['unknown', { kind: 'activity', activity: 'a9' }]);
  assert.deepEqual(refused(() => recipe.uses(document, { device: 'd9' })), ['unknown', { kind: 'device', device: 'd9' }]);
  assert.deepEqual(refused(() => recipe.uses(document, { activity: 'a9' })), ['unknown', { kind: 'activity', activity: 'a9' }]);
  for (const call of [recipe.remove, recipe.uses] as const) {
    assert.deepEqual(refused(() => call(document, { sequence: 's9' })), ['unknown', { kind: 'sequence', sequence: 's9' }]);
  }
});

test('a device, an activity and an activity\'s device go to another position, and a position there is none of is refused', () => {
  const document = everywhere();
  const devices = recipe.move(document, { device: 'd2' }, 0);
  assert.deepEqual(devices.effects, []);
  assert.deepEqual(devices.document.devices.map((one) => one.id), ['d2', 'd1']);
  assert.deepEqual(devices.document.activities, document.activities);
  assert.deepEqual(recipe.move(devices.document, { device: 'd2' }, 1).document, document);
  assert.deepEqual(recipe.move(document, { activity: 'a1' }, 1).document.activities.map((one) => one.id), ['a2', 'a1']);
  const within = recipe.move(document, { activity: 'a1', device: 'd1' }, 1).document;
  assert.deepEqual(within.activities[0]!.devices.map((one) => one.device), ['Receiver', 'Television']);
  assert.deepEqual(within.devices, document.devices);
  // Where it already is, is a position too.
  assert.deepEqual(recipe.move(document, { device: 'd1' }, 0).document, document);
  assert.deepEqual(readRecipe(JSON.parse(JSON.stringify(within))), within);
  for (const to of [2, -1, 0.5]) {
    assert.deepEqual(refused(() => recipe.move(document, { device: 'd1' }, to)), ['invalid', { kind: 'device', device: 'd1' }]);
    assert.deepEqual(refused(() => recipe.move(document, { activity: 'a1' }, to)), ['invalid', { kind: 'activity', activity: 'a1' }]);
    assert.deepEqual(refused(() => recipe.move(document, { activity: 'a1', device: 'd1' }, to)), ['invalid', { kind: 'activity-device', activity: 'a1', device: 'd1' }]);
  }
  // A device the activity does not use has no position in it.
  assert.deepEqual(refused(() => recipe.move(document, { activity: 'a2', device: 'd1' }, 0)), ['unknown', { kind: 'activity-device', activity: 'a2', device: 'd1' }]);
  assert.deepEqual(refused(() => recipe.move(document, { device: 'd9' }, 0)), ['unknown', { kind: 'device', device: 'd9' }]);
});

test('a device\'s commands and inputs are its definition\'s, in its order, and a device that carries none is refused and not answered with an empty list', () => {
  const document = small();
  assert.deepEqual(recipe.commands(document, 'd1'), [
    { name: 'VolumeUp', changed: false, learned: false, removed: false },
    { name: 'VolumeDown', changed: false, learned: false, removed: false },
    { name: 'InputHdmi1', changed: false, learned: false, removed: false },
  ]);
  assert.deepEqual(recipe.inputs(document, 'd1'), ['HDMI 1']);
  assert.deepEqual(refused(() => recipe.commands(document, 'd9')), ['unknown', { kind: 'device', device: 'd9' }]);
  const bare = recipe.open(least());
  for (const call of [recipe.commands, recipe.inputs] as const) {
    assert.throws(() => call(bare, 'd1'), (error: unknown) => error instanceof RecipeError && /carries no definition/.test(error.message));
  }
});

test('the document\'s own commands of a device, of version 2, mark a command changed or learned and add one the definition lacks; devices says which device has a learned one', () => {
  const json = JSON.parse(JSON.stringify(small())) as { devices: Json[] };
  json.devices[0]!['commands'] = {
    VolumeUp: { code: { keycode: 'G:NEC 32 Bit:()(0x9)():3' } },
    VolumeDown: { sending: { copies: 2 } },
    Netflix: { code: { learned: [9000, 4500], periodNs: 26315 } },
  };
  const document = recipe.open(json);
  assert.deepEqual(recipe.commands(document, 'd1'), [
    { name: 'VolumeUp', changed: true, learned: false, removed: false },
    // How a command is sent is no change of its code.
    { name: 'VolumeDown', changed: false, learned: false, removed: false },
    { name: 'InputHdmi1', changed: false, learned: false, removed: false },
    { name: 'Netflix', changed: true, learned: true, removed: false },
  ]);
  assert.deepEqual(recipe.devices(document).map((one) => [one.id, one.learned]), [['d1', true], ['d2', false]]);
  // The control: the same document without its own commands answers as the definition alone.
  assert.deepEqual(recipe.devices(small()).map((one) => one.learned), [false, false]);
});

test('uses lists a power order among the places that name a device, as the removal settles it', () => {
  const json = JSON.parse(JSON.stringify(small())) as { activities: Json[] };
  json.activities[0]!['powerOrder'] = ['Receiver', 'Television'];
  const document = recipe.open(json);
  const order = { kind: 'power-order', activity: 'a1', device: 'd1' };
  // The television's part and the role it alone has there, the picture, come before its place in the power order.
  const part = { kind: 'activity-device', activity: 'a1', device: 'd1' };
  const role = { kind: 'role', activity: 'a1', role: 'Display' };
  // And last the activity's attention mark, naming no key: the made up definitions' codes cannot be read.
  const attention = { kind: 'attention', activity: 'a1' };
  assert.deepEqual(recipe.uses(document, { device: 'd1' }), [part, role, order, attention]);
  const change = recipe.remove(document, { device: 'd1' });
  assert.deepEqual(change.effects.map((one) => [one.place, one.effect]), [[part, 'changed'], [role, 'changed'], [order, 'changed'], [attention, 'changed']]);
  assert.deepEqual(change.document.activities[0]!.powerOrder, ['Receiver']);
  // The control: without a power order the same question lists the activity's part, the role and the mark alone.
  assert.deepEqual(recipe.uses(small(), { device: 'd1' }), [part, role, attention]);
});

test('a document carrying a Harmony Touch\'s own block of the earlier form never reaches a change: opening it is refused, naming the converter', () => {
  assert.throws(() => recipe.open({ ...least(), model: { name: 'Harmony Touch' }, touch: {} }),
    (error: unknown) => error instanceof RecipeError && /describeTouchDocument/.test(error.message));
  // The control: the same document without the block opens, and every change takes it.
  const plain = recipe.open({ ...least(), model: { name: 'Harmony Touch' } });
  assert.equal(recipe.setDevice(plain, 'd1', { name: 'Screen' }).document.devices[0]!.name, 'Screen');
});

test('check lists a name the build cannot draw, by the family\'s own judgement, for a device and a switched on activity, and no name that is only too wide, which the build cuts short', () => {
  const reference = (name: string): Record<string, unknown> =>
    JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
  const named = (name: string, device: string | undefined, activity: string | undefined) => {
    let document = recipe.open(reference(name));
    if (device !== undefined) document = recipe.setDevice(document, 'd1', { name: device }).document;
    if (activity !== undefined) document = recipe.setActivity(document, 'a1', { name: activity }).document;
    return recipe.check(document).filter((one) => one.code === 'name-not-drawable').map((one) => [one.place, one.message]);
  };
  // A name too wide for its place is cut short with `..` by the build and reported, so the check lists
  // none: on the Harmony One a device's name wider than its device list row and an activity's "Starting" line wider
  // than the start up screen; on the Harmony 650 a device's name wider than a corner of 59 pixels and an activity's
  // wider than its activity menu row of 122.
  const long = 'A'.repeat(20);
  assert.deepEqual(named('one-test', long, long), []);
  assert.deepEqual(named('one-test', 'Living Room TV', 'Movie Night Extra'), []);
  assert.deepEqual(named('h650-test', 'Living Room TV', 'Movie Night Extra'), []);
  assert.deepEqual(named('h650-test', long, long), []);
  assert.deepEqual(named('h650-test', 'TV', 'Netflix and chill'), []);
  // A letter of a Latin letter language our faces draw is spelled into the build's fonts, so a name with one is drawn
  // on both screen families, `drawnLetters`.
  assert.deepEqual(named('h650-test', 'Télé', 'Ça va'), []);
  assert.deepEqual(named('one-test', 'Łódź', 'ÉCRAN'), []);
  // A letter our faces do not hold, W with a circumflex, is listed naming the letter rather than thrown out of the
  // check, and in the same words on both screen families, since their faces are one catalogue: no font number, which
  // means nothing to the person who typed the name. A setup taken over with such a name is listed like any other.
  const lacking = [
    [{ kind: 'device', device: 'd1' }, 'the build cannot draw the device Ŵow\'s name: the letters its screens draw hold no \'Ŵ\''],
    [{ kind: 'activity', activity: 'a1' }, 'the build cannot draw the activity Ŵow\'s name: the letters its screens draw hold no \'Ŵ\''],
  ];
  assert.deepEqual(named('h650-test', 'Ŵow', 'Ŵow'), lacking);
  assert.deepEqual(named('one-test', 'Ŵow', 'Ŵow'), lacking);
  // An activity switched off is left out of the build, so its name is not judged, even for a letter.
  let off = recipe.setActivity(recipe.open(reference('one-test')), 'a1', { name: 'Ŵow' }).document;
  off = recipe.setActivity(off, 'a1', { enabled: false }).document;
  assert.deepEqual(recipe.check(off).filter((one) => one.code === 'name-not-drawable'), []);
  // The Harmony Touch and the Harmony 350 draw no name the build can refuse, so their families judge none.
  assert.deepEqual(named('h350-test', long, long), []);
  assert.deepEqual(named('h350-test', 'Ŵow', 'Ŵow'), []);
});

test('check lists a device name the name grammar refuses on every compiled family, the Harmony 350 that draws no name among them', () => {
  const reference = (name: string): Record<string, unknown> =>
    JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
  const listed = (name: string, device: string) => {
    const document = recipe.setDevice(recipe.open(reference(name)), 'd1', { name: device }).document;
    return recipe.check(document).filter((one) => one.severity === 'error').map((one) => [one.code, one.place, one.message]);
  };
  // A state variable is named `<label>_<property>_<values>`, so an underscore in a device's name is refused by every
  // compiled build, `deviceNameRefusal`, and the Harmony 350's build, which judges no drawing, refused it unlisted.
  const why = 'the build cannot take the device Tele_Box\'s name: a device\'s name holds no underscore, which the name grammar parts a variable\'s name at';
  for (const name of ['h350-test', 'one-test', 'h650-test']) {
    assert.deepEqual(listed(name, 'Tele_Box'), [['invalid', { kind: 'device', device: 'd1' }, why]], name);
  }
  // The control: a name with a letter beyond ASCII and none of the grammar's separators is taken by all three, and the
  // Harmony Touch, whose documents name a device by text alone, takes the underscore too.
  for (const name of ['h350-test', 'one-test', 'h650-test']) assert.deepEqual(listed(name, 'Télé'), [], name);
  assert.deepEqual(listed('touch-test', 'Tele_Box'), []);
});

test('the Harmony One\'s check lists an activity screen entry\'s label its build cannot draw, in the build\'s own words', () => {
  const reference = (name: string): Record<string, unknown> =>
    JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Record<string, unknown>;
  const labelled = (name: string, label: string) => {
    const document = recipe.open(reference(name));
    const activity = document.activities[0]!;
    const deviceId = (device: string) => document.devices.find((one) => one.name === device)!.id!;
    // The activity's own entries, the first that sends a command given `label`.
    const first = (activity.screen ?? []).findIndex((item) => 'device' in item);
    const items = (activity.screen ?? []).flatMap((item, at) => {
      if (!('command' in item)) return [];
      const entry = { device: deviceId(item.device), command: item.command };
      return [at === first ? { ...entry, label } : entry];
    });
    const changed = recipe.setScreen(document, { activity: activity.id! }, items).document;
    return recipe.check(changed).filter((one) => one.severity === 'error').map((one) => one.message);
  };
  // W with a circumflex is a letter our faces do not hold: both screen families list it naming the letter, which is
  // what their builds refuse with.
  const lacking = [
    'activity TV kijken\'s screen shows KPN\'s Teletext as \'Ŵow\', which it cannot draw: the letters its screens draw hold no \'Ŵ\'',
  ];
  assert.deepEqual(labelled('one-test', 'Ŵow'), lacking);
  assert.deepEqual(labelled('h650-test', 'Ŵow'), lacking);
  // The control: an accented label our face draws is listed by neither.
  assert.deepEqual(labelled('one-test', 'Žluť'), []);
  assert.deepEqual(labelled('h650-test', 'Žluť'), []);
});
