/**
 * **The document toolkit's changes are the same calls for every model**, a document having one shape for every
 * remote: a device, an activity
 * and a sequence renamed, removed and added, a key's every press, a screen whole, a device's timing, power and channel
 * tuning member by member, one command's code and tuning, an activity's opening screen, favourites, power order and
 * extra steps, the remote's settings, and a definition fetched again, each on a document that states the fields of
 * version 2, and each answered the same way on a Harmony One and a Harmony Touch.
 *
 * **What is claimed, on the two reference documents, with nothing attached and no archive**:
 *
 * * **A rename follows every field that names the thing**, counted over the document's own words: after renaming a
 *   device not one mention of its old name is left and its new name stands where the old one stood, the same number of
 *   times; renamed back the document is the one before. A sequence's new name follows to the keys and the screen
 *   entries that run it. The control for each count is the count before.
 * * **A removal settles exactly what `uses` lists**: the effects' places are the places `uses` answers, in order, and
 *   afterwards the document names the removed thing nowhere and still reads as a recipe. A sequence that sends only to
 *   a removed device goes with it, and so does everything that ran it.
 * * **Ids are never given twice**: the device removed last leaves its number behind, and the next device added takes
 *   the one after it; the control is the same addition on that document with its record of ids taken out, which gives
 *   the removed number again.
 * * **`setKey` takes every press the model's places give the owner**: a held press and a gesture's double press on a
 *   Harmony Touch, a sequence of the activity's own on an activity's key on both; and answers **not on this model** for
 *   a press the key lacks, a gesture in a device's own map, and a command a Touch's number pad would draw on no key, the
 *   family's own refusal, which `check` lists in a document that holds one. Each refusal has its accepted control.
 * * **The rest of the changes write what they are given**, member by member, and give it back with `'default'`: the
 *   questions answer the person's value after the change and the family's after the default, and a document given back
 *   whole is the one before.
 * * **`refreshDevice` replaces the definition alone**, every other field and every choice staying, and reports each
 *   choice that names a command the new definition lacks, which `check` then lists; the control is the same definition
 *   fetched again, which reports nothing and changes nothing.
 * * **`check` holds a step or an entry to its device's commands**, from a carried definition, or from the archive given
 *   for a device carrying none; the control is the same document naming a command the device has.
 * * **Plain data**: no returned document shares an object with the one given or with what a caller passed in.
 *
 * **What is not claimed**: that a model's build reads what a change writes. That is what `check` lists, and what each
 * family's build tests hold. Nothing is recorded as proving it: it holds of the FHSDK as a whole, and `setKey` and
 * the questions answer not built on the models whose families have no maps yet, and favourite channels are not built on
 * any. A device and an activity renamed are shown for every model: a rename is a change of the document
 * alone, the same call whatever the model, and no family takes part in it.
 *
 * Scope: the Harmony One, skin 54, and the Harmony Touch, the two models whose families state their maps; the Harmony
 * 300 for a screen a model does not have. No remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { buildFromRecipe, NotBuiltError, readRecipe, recipe, RecipeError } from '../../src/index.ts';
import type { CatalogueSource } from '../../src/catalogue/catalogue.ts';
import { carriedCatalogue } from '../../src/catalogue/carried.ts';
import type { CarriedDevice } from '../../src/catalogue/search.ts';
import { readEarlierTouchSetupFile } from '../../src/families/harmony-touch/earlierform.ts';
import { describeTouchDocument, TOUCH_MAPS, touchSetupOfDocument } from '../../src/families/harmony-touch/recipemaps.ts';
import { favouritesShownBy, unbuiltFields, type Recipe } from '../../src/recipe/recipe.ts';
import type { ActivityDeviceChoice, Change, Owner, Place } from '../../src/recipe/toolkit.ts';

type Json = any;
const REFERENCES = new URL('../references/', import.meta.url);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** The Harmony One's test setup, opened, so every device and activity has its id. */
const oneTest = (): Recipe => recipe.open(JSON.parse(readFileSync(new URL('one-test.json', REFERENCES), 'utf8')));

/**
 * The bench Touch's test setup in the one shape, opened. **One helper whichever form the reference is in**: a document
 * still carrying the Touch's own block of the earlier form is converted by `describeTouchDocument`, the definitions it
 * carries serving as its catalogue; a document of version 2 is opened as it is.
 */
const touchTest = (): Recipe => {
  const json = JSON.parse(readFileSync(new URL('touch-test.json', REFERENCES), 'utf8'));
  if (json.touch === undefined) return recipe.open(json);
  const file = readEarlierTouchSetupFile(json);
  const { touch: _touch, ...plain } = file;
  return recipe.open(describeTouchDocument(file, carriedCatalogue(plain as Recipe)!));
};

/** The two references by model, for a test that asks both the same. */
const BOTH: readonly (readonly [string, () => Recipe])[] = [['Harmony One', oneTest], ['Harmony Touch', touchTest]];

/** The two references each with a sequence: the One's with the fields of version 2 put in, `oneStated`, and the Touch's. */
const SEQUENCED: readonly (readonly [string, () => Recipe])[] = [['Harmony One', () => oneStated()], ['Harmony Touch', touchTest]];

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

/** Whether a call refused as a function not built, under this contract. */
const notBuilt = (contract: string) => (error: unknown): boolean =>
  error instanceof NotBuiltError && error.contract === contract;

/**
 * How often a name stands as a value in a document's own words: its JSON without the carried definitions and the
 * protocols, which are the catalogue's text and may hold a manufacturer's name a rename does not touch, and without the
 * inputs an activity chooses, which are the catalogue's names too: the Denon's input for the player is named Blu-ray.
 * Nor an activity's attention mark, which records a device removed by the name it had, on purpose: the
 * tests of the mark hold what it names, `toolkitattention.test.ts`.
 */
const mentions = (document: Recipe, name: string): number => {
  const own = {
    ...document,
    devices: document.devices.map(({ definition: _definition, ...rest }) => rest),
    activities: document.activities.map(({ attention: _attention, ...one }) => ({ ...one, devices: one.devices.map(({ input: _input, ...rest }) => rest) })),
    protocols: undefined,
  };
  return JSON.stringify(own).split(JSON.stringify(name)).length - 1;
};

/** Hold a change to what every change keeps: the document given is untouched, and the new one reads as a recipe. */
function kept(before: Recipe, change: () => Change): Change {
  const given = JSON.stringify(before);
  const result = change();
  assert.equal(JSON.stringify(before), given, 'the document given was changed');
  assert.deepEqual(readRecipe(copy(result.document)), result.document);
  return result;
}

/** A device's definition as a search would fetch it, from a device the document carries. */
const fetched = (document: Recipe, name: string): CarriedDevice => {
  const device = document.devices.find((one) => one.name === name)!;
  return { source: 'test', entry: device.device, definition: copy(device.definition!), protocols: copy(document.protocols ?? []) };
};

/**
 * The Harmony One's reference with the fields of version 2 put in through the toolkit itself, each naming the KPN:
 * a power order, extra steps at the start and the end, a sequence, a key running it, a key and a screen entry in the
 * LG TV's own map, a timing and a channel tuning, so a change on the One meets every field a Touch document states.
 */
function oneStated(): Recipe {
  let document = oneTest();
  document = recipe.setActivity(document, 'a1', {
    powerOrder: ['d3', 'd1', 'd4'],
    start: [{ device: 'd4', command: 'Info' }, { pause: 5 }, { device: 'd4', channel: '07' }],
    end: [{ device: 'd1', command: 'PowerToggle' }],
  }).document;
  document = recipe.addSequence(document, 'a1', { name: 'Zappen', steps: [{ device: 'd4', command: 'ChannelUp' }, { pause: 3 }, { device: 'd4', command: 'Info' }] }).document;
  // The reference's own sequence, Plasma kijken's Radio, holds s1, so Zappen is s2.
  document = recipe.setKey(document, { owner: { activity: 'a1' }, key: 'Info' }, { sequence: 's2' }).document;
  document = recipe.setScreen(document, { activity: 'a1' }, [{ sequence: 's2' }, { device: 'd4', command: 'Guide', label: 'Gids' }]).document;
  document = recipe.setKey(document, { owner: { device: 'd1' }, key: 'Guide' }, { device: 'd4', command: 'Guide' }).document;
  document = recipe.setScreen(document, { device: 'd1' }, [{ device: 'd4', command: 'Teletext' }]).document;
  document = recipe.setDevice(document, 'd4', { timing: { interKeyDelay: 400 }, channelTuning: { fixedDigits: 3 } }).document;
  return document;
}

// ---------------------------------------------------------------------------------------------------
// Renames, removals and ids, through every field of version 2
// ---------------------------------------------------------------------------------------------------

test('on both references a device renamed follows it into every field that names it, and renamed back is the document before', () => {
  for (const [model, document, id, name] of [['Harmony One', oneStated(), 'd4', 'KPN'], ['Harmony Touch', touchTest(), 'd5', 'KPN'], ['Harmony Touch', touchTest(), 'd3', 'Blu-ray']] as const) {
    const before = mentions(document, name);
    // The control for the count: the old name stands where it was counted, the new one nowhere.
    // Every key of a whole map sending one of its commands names it, which most of these are.
    assert.equal(before, ({ 'Harmony One KPN': 103, 'Harmony Touch KPN': 77, 'Harmony Touch Blu-ray': 67 } as Record<string, number>)[`${model} ${name}`], `${model}: ${name} is named ${before} times`);
    assert.equal(mentions(document, 'Kabel'), 0);
    const change = kept(document, () => recipe.setDevice(document, id, { name: 'Kabel' }));
    assert.deepEqual(change.effects, []);
    assert.equal(mentions(change.document, name), 0, `${model}: ${name} is still named`);
    assert.equal(mentions(change.document, 'Kabel'), before, model);
    assert.deepEqual(recipe.setDevice(change.document, id, { name }).document, document, model);
  }
});

test('on both references an activity renamed changes its name alone, a name another activity holds is refused, and renamed back is the document before', () => {
  for (const [model, open] of BOTH) {
    const document = open();
    const [first, second] = document.activities;
    const change = kept(document, () => recipe.setActivity(document, first!.id!, { name: 'Kijken' }));
    assert.deepEqual(change.effects, []);
    // Everything but the one name is the document before: an activity is named nowhere else, every field takes its id.
    assert.equal(change.document.activities[0]!.name, 'Kijken', model);
    assert.deepEqual({ ...change.document, activities: change.document.activities.slice(1) }, { ...document, activities: document.activities.slice(1) }, model);
    assert.deepEqual(recipe.setActivity(change.document, first!.id!, { name: first!.name }).document, document, model);
    // The control: the name of the second activity is taken, and the refusal names the activity being changed.
    assert.deepEqual(refused(() => recipe.setActivity(document, first!.id!, { name: second!.name })), ['invalid', { kind: 'activity', activity: first!.id }], model);
  }
});

/**
 * Where the One's reference with its stated fields names the KPN, written out from what `oneStated` put there and what
 * the reference itself holds, independently of the toolkit's walk: the LG TV's own key and screen entry; Watch TV's
 * devices, the role of changing channels, which the KPN alone has there, power order, its screen entry, its sequence
 * Zappen with the screen entry and the key running it, and two of its extra steps; and Plasma's activity's devices, the
 * same role, two screen entries, and its sequence Radio, which sends to the KPN alone, with the screen entry running it.
 * Last, the two activities that used the KPN, each marked as needing attention, since a removal marks every
 * activity that used the device: which keys do otherwise is read off the maps, not the walk, and held by
 * `toolkitattention.test.ts`.
 */
/**
 * The keys of an activity's whole map that send one of the KPN's commands, in the map's order, read off the document:
 * each a place naming the KPN, which the walk lists after the activity's other places.
 */
const kpnKeysOf = (document: Recipe, activity: string): Place[] => (document.activities.find((one) => one.id === activity)!.keys ?? [])
  .filter((one) => 'device' in one.action && one.action.device === 'KPN')
  .map((one): Place => ({ kind: 'key', owner: { activity }, key: one.key }));

const oneKpnNamedAt = (document: Recipe): readonly Place[] => [
  { kind: 'key', owner: { device: 'd1' }, key: 'Guide' },
  { kind: 'screen-item', owner: { device: 'd1' }, item: 0 },
  { kind: 'activity-device', activity: 'a1', device: 'd4' },
  { kind: 'role', activity: 'a1', role: 'ChannelChanging' },
  { kind: 'power-order', activity: 'a1', device: 'd4' },
  { kind: 'screen-item', owner: { activity: 'a1' }, item: 1 },
  { kind: 'sequence', sequence: 's2' },
  { kind: 'screen-item', owner: { activity: 'a1' }, item: 0 },
  { kind: 'key', owner: { activity: 'a1' }, key: 'Info' },
  { kind: 'step', activity: 'a1', when: 'start', step: 0 },
  { kind: 'step', activity: 'a1', when: 'start', step: 2 },
  ...kpnKeysOf(document, 'a1'),
  { kind: 'activity-device', activity: 'a5', device: 'd4' },
  { kind: 'role', activity: 'a5', role: 'ChannelChanging' },
  { kind: 'screen-item', owner: { activity: 'a5' }, item: 0 },
  { kind: 'screen-item', owner: { activity: 'a5' }, item: 1 },
  { kind: 'sequence', sequence: 's1' },
  { kind: 'screen-item', owner: { activity: 'a5' }, item: 3 },
  ...kpnKeysOf(document, 'a5'),
  { kind: 'attention', activity: 'a1' },
  { kind: 'attention', activity: 'a5' },
];

test('on both references removing a device settles exactly the places uses lists, a sequence sending to it alone going with everything that ran it', () => {
  // The two answers come from one walk, so their agreement alone could not fail: on the One both are also held to the
  // places written out by hand and the keys read off the document, `oneKpnNamedAt`, which a walk that missed or
  // invented a place would not match. The keys of the activities' maps that send the KPN's commands are 29 and 30.
  const stated = oneStated();
  assert.deepEqual([kpnKeysOf(stated, 'a1').length, kpnKeysOf(stated, 'a5').length], [29, 30]);
  assert.deepEqual(recipe.uses(stated, { device: 'd4' }), oneKpnNamedAt(stated));
  assert.deepEqual(recipe.remove(stated, { device: 'd4' }).effects.map((one) => one.place), oneKpnNamedAt(stated));
  const cases = [['Harmony One', oneStated(), 'd4', 'KPN', 'Zappen'], ['Harmony Touch', touchTest(), 'd3', 'Blu-ray', 'Test Sequence']] as const;
  for (const [model, document, id, name, sequence] of cases) {
    const places = recipe.uses(document, { device: id });
    const kinds = new Set(places.map((one: Place) => one.kind));
    // Among them a sequence, the keys and entries that run it, and on the One a power order and extra steps.
    assert.ok(kinds.has('sequence') && kinds.has('key') && kinds.has('screen-item') && kinds.has('activity-device'), `${model}: ${[...kinds].join(', ')}`);
    if (model === 'Harmony One') assert.ok(kinds.has('power-order') && kinds.has('step'), [...kinds].join(', '));
    const change = kept(document, () => recipe.remove(document, { device: id }));
    assert.deepEqual(change.effects.map((one) => one.place), places, model);
    assert.ok(change.effects.every((one) => one.message.length > 0));
    assert.equal(mentions(change.document, name), 0, `${model}: ${name} is still named`);
    // The sequence went, and nothing runs it any more.
    assert.equal(mentions(change.document, sequence), 0, `${model}: ${sequence} is still named`);
    assert.ok(recipe.sequences(change.document).every((one) => one.name !== sequence));
    // The control: a device nothing names goes with no effect.
    const lone = recipe.addDevice(document, { name: 'Spare', device: fetched(document, document.devices[0]!.name) }).document;
    const spare = lone.devices.at(-1)!.id!;
    assert.deepEqual(recipe.uses(lone, { device: spare }), []);
    assert.deepEqual(recipe.remove(lone, { device: spare }).effects, []);
  }
});

test('on the One what stays after a removal is what did not name the device: the pause of an extra step list, the rest of a power order', () => {
  const document = oneStated();
  const activity = recipe.remove(document, { device: 'd4' }).document.activities[0]!;
  assert.deepEqual(activity.start, [{ pause: 5 }]);
  assert.deepEqual(activity.end, [{ device: 'LG TV', command: 'PowerToggle' }]);
  assert.deepEqual(activity.powerOrder, ['Denon', 'LG TV']);
  // The LG TV's own map keeps its key that sent the KPN's Guide, doing nothing, and its stated screen, a person's list,
  // is kept empty.
  const tv = recipe.remove(document, { device: 'd4' }).document.devices[0]!;
  assert.deepEqual(tv.keys?.find((one) => one.key === 'Guide')?.action, { nothing: true });
  assert.deepEqual(tv.screen, []);
});

/** The roles a change reports left with no device, as `activity id: role`, in the order it reports them. */
const rolesLeft = (change: Change): string[] => change.effects
  .flatMap((one) => (one.place.kind === 'role' ? [`${one.place.activity}: ${one.place.role}`] : []));

/** An activity's devices as `setActivity` takes them, by id, with one device's roles given otherwise. */
function devicesOf(document: Recipe, activity: number, roles: Readonly<Record<string, readonly string[]>> = {}): Json[] {
  const idOf = (name: string): string => document.devices.find((one) => one.name === name)!.id!;
  return document.activities[activity]!.devices.map((used) => ({
    device: idOf(used.device), ...(used.input === undefined ? {} : { input: used.input }), roles: roles[used.device] ?? used.roles,
  }));
}

/**
 * **A removal says which roles it leaves with no device**: each role the removed device had in an activity that no
 * other device of the activity has is an effect at that role, naming the activity and the role, and `uses` lists the
 * same places. Written out from the two references' own activities, not from the walk: on the Touch the receiver has
 * the volume in four activities and nothing else has, and the LG TV six roles in four activities; on the One the Denon the volume
 * in two, and the LG TV three roles in two. **The control** is a role another device still has: the switch box given
 * the picture as well, the LG TV's removal leaves that activity's picture done and reports its volume alone.
 */
test('on both references removing a device reports each role it leaves with no device in each activity, and uses lists the same places', () => {
  const cases = [
    ['Harmony Touch', touchTest(), 'd2', ['a1: Volume', 'a2: Volume', 'a3: Volume', 'a5: Volume']],
    ['Harmony Touch', touchTest(), 'd1', ['a1: Display', 'a1: ChannelChanging', 'a2: Display', 'a4: Volume', 'a4: Display', 'a5: Display']],
    ['Harmony One', oneTest(), 'd3', ['a1: Volume', 'a2: Volume']],
    ['Harmony One', oneTest(), 'd1', ['a1: Display', 'a4: Display', 'a4: Volume']],
  ] as const;
  for (const [model, document, id, expected] of cases) {
    const change = kept(document, () => recipe.remove(document, { device: id }));
    assert.deepEqual(rolesLeft(change), expected, `${model} ${id}`);
    assert.deepEqual(recipe.uses(document, { device: id }).filter((one) => one.kind === 'role'), change.effects.map((one) => one.place).filter((one) => one.kind === 'role'), `${model} ${id}`);
    // Each role is reported right after the activity's own part, so a person reads the two together.
    const places = change.effects.map((one) => one.place.kind);
    places.forEach((kind, at) => { if (kind === 'role') assert.ok(places[at - 1] === 'role' || places[at - 1] === 'activity-device', `${model} ${id} at ${at}`); });
  }
  // The sentence names the activity, the role and the device that had it.
  const receiver = recipe.remove(touchTest(), { device: 'd2' }).effects.find((one) => one.place.kind === 'role')!;
  assert.deepEqual(receiver, {
    place: { kind: 'role', activity: 'a1', role: 'Volume' }, effect: 'changed',
    message: 'activity Watch TV\'s role Volume was Denon AV Receiver\'s, and no device of the activity has it now',
  });
  // The control: the switch box given the picture as well, through the toolkit, which reports no role lost by that.
  for (const [model, document, id, switchBox, expected] of [
    ['Harmony Touch', touchTest(), 'd1', 3, ['a1: Display', 'a1: ChannelChanging', 'a2: Display', 'a4: Volume', 'a5: Display']],
    ['Harmony One', oneTest(), 'd1', 3, ['a1: Display', 'a4: Volume']],
  ] as const) {
    const activity = document.activities[switchBox]!;
    const given = recipe.setActivity(document, activity.id!, { devices: devicesOf(document, switchBox, { Switch: ['Display'] }) });
    assert.deepEqual(given.effects, [], model);
    assert.deepEqual(rolesLeft(recipe.remove(given.document, { device: id })), expected, model);
  }
  // A device with no role, the switch, takes no role with it.
  const lone = touchTest();
  const passThrough = lone.devices.find((one) => one.name === 'Switch')!.id!;
  assert.deepEqual(rolesLeft(recipe.remove(lone, { device: passThrough })), []);
});

/**
 * **`setActivity` dropping a device says the same**: a role no device of the activity has afterwards is an effect at it,
 * in the removal's sentence; the control is the same drop with the role given to the device that stays, which reports
 * nothing. On the Touch's Watch TV and the One's Film kijken, each dropping its receiver.
 */
test('on both references setActivity dropping a device reports each role no device has afterwards, and none where another device takes it', () => {
  for (const [model, document, activity, receiver, keeper] of [
    ['Harmony Touch', touchTest(), 0, 'Denon AV Receiver', 'LG TV'],
    ['Harmony One', oneTest(), 1, 'Denon', 'Kodi'],
  ] as const) {
    const now = document.activities[activity]!;
    const left = devicesOf(document, activity).filter((one) => one.device !== document.devices.find((d) => d.name === receiver)!.id);
    const dropped = kept(document, () => recipe.setActivity(document, now.id!, { devices: left }));
    // The role and nothing else, and no mark, since a change a person makes is one they see: the keys stay as the
    // document states them, the volume keys still naming the receiver, until the person resets them.
    assert.deepEqual(dropped.effects.map((one) => one.place), [{ kind: 'role', activity: now.id, role: 'Volume' }], model);
    assert.deepEqual(dropped.document.activities[activity]!.attention, undefined, model);
    assert.deepEqual(dropped.document.activities[activity]!.keys, now.keys, model);
    assert.deepEqual(dropped.effects[0], {
      place: { kind: 'role', activity: now.id, role: 'Volume' }, effect: 'changed',
      message: `activity ${now.name}'s role Volume was ${receiver}'s, and no device of the activity has it now`,
    }, model);
    // Reset, the volume keys that sent the receiver's commands send nothing, each said at its key.
    const reset = recipe.resetKeys(dropped.document, { activity: now.id! });
    const volumeUp = reset.effects.find((one) => one.place.kind === 'key' && one.place.key === 'VolumeUp' && one.place.press === 'short');
    assert.match(volumeUp!.message, new RegExp(`^activity ${now.name}'s VolumeUp sent ${receiver}'s \\w+ and sends nothing now$`), model);
    // The control: the device that stays takes the volume, and no role is left with no device, and no key moves either.
    const taken = devicesOf(document, activity, { [keeper]: [...now.devices.find((one) => one.device === keeper)!.roles, 'Volume'] })
      .filter((one) => one.device !== document.devices.find((d) => d.name === receiver)!.id);
    const given = kept(document, () => recipe.setActivity(document, now.id!, { devices: taken })).effects;
    assert.deepEqual(given, [], model);
  }
});

test('on both references a sequence is removed with every key, entry and step that ran it, and renamed with each of them following', () => {
  for (const [model, document] of [['Harmony One', oneStated()], ['Harmony Touch', touchTest()]] as const) {
    const [sequence] = recipe.sequences(document);
    assert.ok(sequence !== undefined, model);
    const places = recipe.uses(document, { sequence: sequence.id });
    // Written out from the references, independently of the walk: on the One the entry and the key `oneStated` made
    // run Zappen; on the Touch Watch a Blu-ray's ninth screen entry and its Yellow key run the test sequence.
    const expected: Record<string, readonly Place[]> = {
      'Harmony One': [{ kind: 'screen-item', owner: { activity: 'a1' }, item: 0 }, { kind: 'key', owner: { activity: 'a1' }, key: 'Info' }],
      'Harmony Touch': [{ kind: 'screen-item', owner: { activity: 'a2' }, item: 8 }, { kind: 'key', owner: { activity: 'a2' }, key: 'Yellow' }],
    };
    assert.deepEqual(places, expected[model], model);
    const before = mentions(document, sequence.name);
    const renamed = kept(document, () => recipe.setSequence(document, sequence.id, { name: 'Renamed' })).document;
    assert.equal(mentions(renamed, sequence.name), 0, model);
    assert.equal(mentions(renamed, 'Renamed'), before, model);
    assert.deepEqual(recipe.uses(renamed, { sequence: sequence.id }), places, model);
    const change = kept(document, () => recipe.remove(document, { sequence: sequence.id }));
    assert.deepEqual(change.effects.map((one) => one.place), places, model);
    assert.equal(mentions(change.document, sequence.name), 0, model);
    // Its number is kept: the next sequence added is not given it again.
    const next = recipe.addSequence(change.document, recipe.sequences(document)[0]!.activity, { name: 'Next', steps: sequence.steps }).document;
    assert.notEqual(recipe.sequences(next)[0]!.id, sequence.id, model);
  }
});

test('on both references the id of the device and of the activity removed last is not given again, and the record of ids is what keeps it', () => {
  for (const [model, make] of BOTH) {
    const document = make();
    const lastDevice = document.devices.at(-1)!;
    const lastActivity = document.activities.at(-1)!;
    const removed = recipe.remove(recipe.remove(document, { device: lastDevice.id! }).document, { activity: lastActivity.id! }).document;
    const added = recipe.addActivity(recipe.addDevice(removed, { name: 'Again', device: fetched(document, lastDevice.name) }).document, { name: 'Again', type: 'Custom', devices: [] }).document;
    const number = (id: string): number => Number(id.slice(1));
    assert.equal(number(added.devices.at(-1)!.id!), number(lastDevice.id!) + 1, model);
    assert.equal(number(added.activities.at(-1)!.id!), number(lastActivity.id!) + 1, model);
    // The control: without its record of ids the same document would give the removed numbers again, a device's and
    // an activity's alike.
    const { highestIds: _ids, ...forgetful } = removed;
    assert.equal(recipe.addDevice(forgetful, { name: 'Again', device: fetched(document, lastDevice.name) }).document.devices.at(-1)!.id, lastDevice.id, model);
    assert.equal(recipe.addActivity(forgetful, { name: 'Again', type: 'Custom', devices: [] }).document.activities.at(-1)!.id, lastActivity.id, model);
  }
});

test('on both references the id of the sequence removed last is not given again, and the record of ids is what keeps it', () => {
  for (const [model, make] of SEQUENCED) {
    const document = make();
    const number = (id: string): number => Number(id.slice(1));
    // The sequence given the highest id, which on the One is the one `oneStated` added after the reference's own.
    const last = recipe.sequences(document).reduce((a, b) => (number(b.id) > number(a.id) ? b : a));
    const removed = recipe.remove(document, { sequence: last.id }).document;
    const again = { name: 'Again', steps: last.steps };
    const added = recipe.addSequence(removed, last.activity, again).document;
    assert.equal(number(recipe.sequences(added).find((one) => one.name === 'Again')!.id), number(last.id) + 1, model);
    // The control: without its record of ids the same document gives the removed number again.
    const { highestIds: _ids, ...forgetful } = removed;
    assert.equal(recipe.sequences(recipe.addSequence(forgetful, last.activity, again).document).find((one) => one.name === 'Again')!.id, last.id, model);
  }
});

// ---------------------------------------------------------------------------------------------------
// Keys
// ---------------------------------------------------------------------------------------------------

test('on the Touch setKey takes a held press, a gesture\'s double press and a sequence on an activity\'s key, and each answers as the person\'s', () => {
  let document = touchTest();
  document = kept(document, () => recipe.setKey(document, { owner: { device: 'd5' }, key: 'Info', press: 'held' }, { device: 'd5', command: 'Guide' })).document;
  document = kept(document, () => recipe.setKey(document, { owner: { activity: 'a1' }, key: 'SwipeUp', press: 'double' }, { device: 'd1', command: 'Mute' })).document;
  document = kept(document, () => recipe.setKey(document, { owner: { activity: 'a2' }, key: 'Red' }, { sequence: 's1' })).document;
  const held = recipe.key(document, { owner: { device: 'd5' }, key: 'Info', press: 'held' }).presses[0]!;
  assert.deepEqual([held.action, held.isDefault], [{ device: 'd5', command: 'Guide' }, false]);
  const double = recipe.key(document, { owner: { activity: 'a1' }, key: 'SwipeUp', press: 'double' }).presses[0]!;
  assert.deepEqual([double.action, double.isDefault], [{ device: 'd1', command: 'Mute' }, false]);
  const red = recipe.key(document, { owner: { activity: 'a2' }, key: 'Red' }).presses[0]!;
  assert.deepEqual([red.action, red.isDefault], [{ sequence: 'Test Sequence' }, false]);
  // The Touch's build takes all three, so the check lists none of them.
  assert.deepEqual(recipe.check(document), []);
  // Each given back answers the family's again, and the document is the one before.
  let back = recipe.setKey(document, { owner: { device: 'd5' }, key: 'Info', press: 'held' }, 'default').document;
  back = recipe.setKey(back, { owner: { activity: 'a1' }, key: 'SwipeUp', press: 'double' }, 'default').document;
  back = recipe.setKey(back, { owner: { activity: 'a2' }, key: 'Red' }, 'default').document;
  assert.deepEqual(back, touchTest());
});

test('setKey answers not on this model for a press the key lacks, a gesture in a device\'s map and a command the Touch\'s pad draws on no key, each beside its accepted control', () => {
  const touch = touchTest();
  const one = oneTest();
  const at = (owner: object, key: string, press?: string): Place => ({ kind: 'key', owner, key, ...(press === undefined ? {} : { press }) }) as Place;
  // A Harmony One has no long press and no gesture: not on this model. The control, the short press, is taken.
  assert.deepEqual(refused(() => recipe.setKey(one, { owner: { device: 'd1' }, key: 'VolumeUp', press: 'held' }, { nothing: true })), ['not-on-this-model', at({ device: 'd1' }, 'VolumeUp', 'held')]);
  assert.equal(refused(() => recipe.setKey(one, { owner: { device: 'd1' }, key: 'VolumeUp' }, { nothing: true })), undefined);
  // A Touch's key has no double press, its gestures are an activity's: not on this model. The controls are taken.
  assert.deepEqual(refused(() => recipe.setKey(touch, { owner: { device: 'd5' }, key: 'Info', press: 'double' }, { nothing: true })), ['not-on-this-model', at({ device: 'd5' }, 'Info', 'double')]);
  assert.deepEqual(refused(() => recipe.setKey(touch, { owner: { device: 'd5' }, key: 'SwipeUp' }, { nothing: true })), ['not-on-this-model', at({ device: 'd5' }, 'SwipeUp')]);
  assert.equal(refused(() => recipe.setKey(touch, { owner: { activity: 'a1' }, key: 'SwipeUp' }, { nothing: true })), undefined);
  // The Touch's pad places an entry by its command's name: the KPN's Info on Number1 is drawn on no key, its 1 is.
  let message = '';
  try {
    recipe.setKey(touch, { owner: { device: 'd5' }, key: 'Number1' }, { device: 'd5', command: 'Info' });
  } catch (error) {
    assert.ok(error instanceof recipe.ChangeRefused && error.reason === 'not-on-this-model');
    message = error.message;
  }
  assert.match(message, /the pad draws on that key only a command named 1/);
  assert.deepEqual(recipe.setKey(touch, { owner: { device: 'd5' }, key: 'Number1' }, { device: 'd5', command: '1' }).document.devices[4]!.keys!.find((one) => one.key === 'Number1'),
    { key: 'Number1', action: { device: 'KPN', command: '1' } });
  // A key the remote binds itself is unknown to every map, with the family's reason.
  assert.deepEqual(refused(() => recipe.setKey(touch, { owner: { device: 'd5' }, key: 'Off' }, { nothing: true })), ['unknown', at({ device: 'd5' }, 'Off')]);
  // A sequence on a device's own map, and one of another activity, are refused on both models.
  for (const document of [touch, oneStated()]) {
    const [sequence] = recipe.sequences(document);
    const other = document.activities.find((one) => one.id !== sequence!.activity)!.id!;
    assert.deepEqual(refused(() => recipe.setKey(document, { owner: { device: 'd1' }, key: 'Info' }, { sequence: sequence!.id })), ['invalid', at({ device: 'd1' }, 'Info')]);
    assert.deepEqual(refused(() => recipe.setKey(document, { owner: { activity: other }, key: 'Info' }, { sequence: sequence!.id })), ['unknown', { kind: 'sequence', sequence: sequence!.id }]);
  }
});

test('the check lists a pad choice the Touch\'s family refuses with the family\'s own sentence, and a sequence on a key only where the model\'s build takes none', () => {
  const json = copy(touchTest()) as Json;
  json.devices[4].keys = [{ key: 'Number1', action: { device: 'KPN', command: 'Info' } }];
  const problems = recipe.check(recipe.open(json));
  assert.deepEqual(problems.map((one) => [one.severity, one.code, one.place]), [['error', 'not-on-this-model', { kind: 'key', owner: { device: 'd5' }, key: 'Number1' }]]);
  assert.match(problems[0]!.message, /the pad draws on that key only a command named 1/);
  // The control: the command the pad draws there lists nothing.
  json.devices[4].keys = [{ key: 'Number1', action: { device: 'KPN', command: '1' } }];
  assert.deepEqual(recipe.check(recipe.open(json)), []);
  // A sequence on a key is written on the One, whose build takes it, so the check lists nothing at the key.
  const one = oneStated();
  assert.deepEqual(recipe.check(one).filter((p) => p.place.kind === 'key'), []);
  // The control: the same document for a Harmony 350, whose build takes no sequence, has the check say so where it is,
  // beside the key choice the 350's build takes on no key of an activity.
  const h350 = copy(one) as Json;
  h350.model = { name: 'Harmony 350', skin: 104 };
  // The One's settings and choices are no 350's.
  delete h350.settings;
  delete h350.choices;
  const said = recipe.check(recipe.open(h350)).filter((p) => p.place.kind === 'key' && /sequence/.test(p.message));
  assert.deepEqual(said.map((p) => [p.code, p.place]), [['not-built', { kind: 'key', owner: { activity: 'a1' }, key: 'Info' }]]);
  assert.match(said[0]!.message, /puts a sequence on the Info key, which nothing builds for a Harmony 350 yet/);
});

// ---------------------------------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------------------------------

test('on both references a screen is stated whole for an activity and a device, labels and a sequence by id included, and given back by default', () => {
  for (const [model, make] of BOTH) {
    const document = model === 'Harmony One' ? oneStated() : make();
    const [sequence] = recipe.sequences(document);
    const activity = sequence!.activity;
    const items = [{ sequence: sequence!.id }, { device: 'd1', command: 'Mute', label: 'Stil' }, { device: 'd2', command: 'PowerToggle' }];
    const change = kept(document, () => recipe.setScreen(document, { activity }, items));
    const answer = recipe.screen(change.document, { activity });
    assert.equal(answer.isDefault, false, model);
    assert.deepEqual(answer.items.map((one) => ('client' in one ? one.client : 'sequence' in one ? one.sequence : 'subscreen' in one ? one.subscreen : 'channel' in one ? one.channel : `${one.device}.${one.command}.${one.label ?? '-'}`)),
      [sequence!.name, 'd1.Mute.Stil', 'd2.PowerToggle.-'], model);
    // A device's own screen, stated empty, is a person's empty list and not the family's.
    const emptied = recipe.setScreen(document, { device: 'd2' }, []).document;
    assert.deepEqual([recipe.screen(emptied, { device: 'd2' }).isDefault, recipe.screen(emptied, { device: 'd2' }).items], [false, []], model);
    // Given back, the family's list answers again, and the document no longer states one.
    const back = recipe.setScreen(emptied, { device: 'd2' }, 'default').document;
    assert.equal(recipe.screen(back, { device: 'd2' }).isDefault, true, model);
    assert.deepEqual(back, document, model);
    // A sequence on a device's screen, a command the device lacks, a subscreen the owner lacks and a sequence's own label.
    assert.deepEqual(refused(() => recipe.setScreen(document, { device: 'd2' }, [{ sequence: sequence!.id }])), ['invalid', { kind: 'screen-item', owner: { device: 'd2' }, item: 0 }]);
    assert.deepEqual(refused(() => recipe.setScreen(document, { device: 'd2' }, [{ device: 'd1', command: 'Dance' }])), ['unknown', { kind: 'command', device: 'd1', command: 'Dance' }]);
    assert.deepEqual(refused(() => recipe.setScreen(document, { activity }, [{ subscreen: 'More' }])), ['unknown', { kind: 'screen-item', owner: { activity }, item: 0 }]);
    assert.throws(() => recipe.setScreen(document, { activity }, [{ label: 'Go', sequence: sequence!.id }]), notBuilt('recipe.setScreen for a label of a sequence\'s own'));
  }
});

test('a screen on the Harmony 300 and the Harmony 350, the two models without one, is not on this model, and giving one back is still taken', () => {
  const tv = fetched(oneTest(), 'LG TV');
  for (const name of ['Harmony 300', 'Harmony 350']) {
    const document = recipe.addDevice(recipe.create({ name }), { name: 'Television', device: tv }).document;
    assert.deepEqual(refused(() => recipe.setScreen(document, { device: 'd1' }, [])), ['not-on-this-model', { kind: 'device', device: 'd1' }], name);
    assert.deepEqual(recipe.setScreen(document, { device: 'd1' }, 'default').document, document, name);
  }
  // The control: the same screen on a model with one is taken.
  const one = recipe.addDevice(recipe.create({ name: 'Harmony One' }), { name: 'Television', device: tv }).document;
  assert.equal(refused(() => recipe.setScreen(one, { device: 'd1' }, [])), undefined);
});

// ---------------------------------------------------------------------------------------------------
// A device's settings and its commands
// ---------------------------------------------------------------------------------------------------

test('on both references a device\'s timing, power and channel tuning are set member by member, answered as the person\'s, and given back member by member and whole', () => {
  for (const [model, make] of BOTH) {
    const document = make();
    const sent = (d: Recipe) => {
      const press = recipe.key(d, { owner: { device: 'd1' }, key: 'VolumeUp' }).presses[0]!;
      assert.ok('sending' in press, model);
      return press.sending.settings;
    };
    const catalogue = sent(document);
    const timed = kept(document, () => recipe.setDevice(document, 'd1', { timing: { interKeyDelay: catalogue.interKeyDelay.value + 50, pressMinRepeats: 2 } })).document;
    assert.deepEqual([sent(timed).interKeyDelay, sent(timed).pressMinRepeats], [{ value: catalogue.interKeyDelay.value + 50, isDefault: false }, { value: 2, isDefault: false }], model);
    // One member given back: that one is the catalogue's again, the other stays the person's.
    const one = recipe.setDevice(timed, 'd1', { timing: { interKeyDelay: 'default' } }).document;
    assert.deepEqual([sent(one).interKeyDelay, sent(one).pressMinRepeats.isDefault], [catalogue.interKeyDelay, false], model);
    assert.deepEqual(recipe.setDevice(timed, 'd1', { timing: 'default' }).document.devices[0]!.timing, document.devices[0]!.timing, model);
    // Power alike, its steps included: two members set, one given back keeps the other, and the whole given back
    // drops both. A step names a command of the device, and one it does not have is refused where it is named.
    const powered = kept(document, () => recipe.setDevice(document, 'd1', { power: { alwaysOn: true, on: [{ kind: 'send', command: 'Mute' }] } })).document;
    assert.deepEqual(powered.devices[0]!.power, { ...document.devices[0]!.power, alwaysOn: true, on: [{ kind: 'send', command: 'Mute' }] }, model);
    assert.deepEqual(recipe.setDevice(powered, 'd1', { power: { alwaysOn: 'default' } }).document.devices[0]!.power, { ...document.devices[0]!.power, on: [{ kind: 'send', command: 'Mute' }] }, model);
    assert.equal(recipe.setDevice(powered, 'd1', { power: 'default' }).document.devices[0]!.power, undefined, model);
    assert.deepEqual(refused(() => recipe.setDevice(document, 'd1', { power: { on: [{ kind: 'send', command: 'Dance' }] } })), ['unknown', { kind: 'command', device: 'd1', command: 'Dance' }], model);
    // Channel tuning alike: its digits and a step at its start, one given back, and the whole given back.
    const tuned = kept(document, () => recipe.setDevice(document, 'd1', { channelTuning: { fixedDigits: 2, start: [{ kind: 'send', command: 'Mute' }] } })).document;
    assert.deepEqual(tuned.devices[0]!.channelTuning, { ...document.devices[0]!.channelTuning, fixedDigits: 2, start: [{ kind: 'send', command: 'Mute' }] }, model);
    // The Touch's reference states every list of its tuning, empty ones included, so the one given back is gone from it.
    const { start: _start, ...others } = document.devices[0]!.channelTuning ?? {};
    assert.deepEqual(recipe.setDevice(tuned, 'd1', { channelTuning: { start: 'default' } }).document.devices[0]!.channelTuning, { ...others, fixedDigits: 2 }, model);
    assert.equal(recipe.setDevice(tuned, 'd1', { channelTuning: 'default' }).document.devices[0]!.channelTuning, undefined, model);
    assert.deepEqual(refused(() => recipe.setDevice(document, 'd1', { channelTuning: { finish: [{ kind: 'hold', command: 'Dance' }] } })), ['unknown', { kind: 'command', device: 'd1', command: 'Dance' }], model);
    // A value no timing takes is refused, named by the device's name and not its position in the document.
    const device = document.devices[0]!.name;
    let said = '';
    try {
      recipe.setDevice(document, 'd1', { timing: { interKeyDelay: -1 } });
    } catch (error) {
      said = error instanceof Error ? error.message : '';
    }
    assert.ok(said.startsWith(`${device}'s timing`), `${model}: ${said}`);
    assert.deepEqual(refused(() => recipe.setDevice(document, 'd1', { timing: { interKeyDelay: -1 } })), ['invalid', { kind: 'device', device: 'd1' }]);
    assert.deepEqual(refused(() => recipe.setDevice(document, 'd1', { timing: { dance: 1 } as never })), ['invalid', { kind: 'device', device: 'd1' }]);
    // The control: a change stating nothing changes nothing.
    assert.deepEqual(recipe.setDevice(document, 'd1', {}).document, document, model);
  }
});

test('on both references one command\'s code and tuning are set, answered, and put back to the original; a command added is taken away, and a key using it goes back to its default', () => {
  for (const [model, make] of BOTH) {
    const document = make();
    const own = kept(document, () => recipe.setDeviceCommand(document, 'd1', 'VolumeUp', { code: { keycode: 'NEC1:4:0:12' }, sending: { copies: 2, leadInMs: 40 } })).document;
    const volumeUp = recipe
      .commands(own, 'd1')
      .find((one) => one.name === 'VolumeUp');
    const changedOne = {
      name: 'VolumeUp',
      changed: true,
      learned: false,
      removed: false,
    };
    assert.deepEqual(volumeUp, changedOne, model);
    const press = recipe.key(own, { owner: { device: 'd1' }, key: 'VolumeUp' }).presses[0]!;
    assert.ok('sending' in press);
    assert.deepEqual(press.sending.command, { copies: { value: 2, isDefault: false }, leadInMs: { value: 40, isDefault: false } }, model);
    // The values a person tunes, each set on the command, answered as the person's, and given back one by one: a held
    // key's wait and its pace together, and a hold in their place, since a hold excludes the two.
    const tuned = recipe.setDeviceCommand(own, 'd1', 'VolumeUp', { sending: { heldDelayMs: 300, heldPaceMs: 110 } }).document;
    assert.deepEqual(tuned.devices[0]!.commands!['VolumeUp']!.sending, { copies: 2, leadInMs: 40, heldDelayMs: 300, heldPaceMs: 110 }, model);
    const answered = recipe.key(tuned, { owner: { device: 'd1' }, key: 'VolumeUp' }).presses[0]!;
    assert.ok('sending' in answered);
    assert.deepEqual(Object.fromEntries(Object.entries(answered.sending.command!).map(([name, one]) => [name, one.value])), { copies: 2, heldDelayMs: 300, heldPaceMs: 110, leadInMs: 40 }, model);
    assert.deepEqual(
      recipe.setDeviceCommand(tuned, 'd1', 'VolumeUp', { sending: { heldDelayMs: 'default' } }).document.devices[0]!.commands!['VolumeUp']!.sending,
      { copies: 2, leadInMs: 40, heldPaceMs: 110 },
      model,
    );
    // A hold beside the wait or the pace is refused where it is asked, at the command, and the document stays as it
    // was; with the two given back in the same change the hold is taken, which is the control.
    assert.deepEqual(refused(() => recipe.setDeviceCommand(tuned, 'd1', 'VolumeUp', { sending: { holdMs: 500 } })), ['invalid', { kind: 'command', device: 'd1', command: 'VolumeUp' }], model);
    const held = recipe.setDeviceCommand(tuned, 'd1', 'VolumeUp', { sending: { holdMs: 500, heldDelayMs: 'default', heldPaceMs: 'default' } }).document;
    assert.deepEqual(held.devices[0]!.commands!['VolumeUp']!.sending, { copies: 2, leadInMs: 40, holdMs: 500 }, model);
    // One member of the tuning given back keeps the other; the original drops the whole entry.
    assert.deepEqual(recipe.setDeviceCommand(own, 'd1', 'VolumeUp', { sending: { copies: 'default' } }).document.devices[0]!.commands, { VolumeUp: { code: { keycode: 'NEC1:4:0:12' }, sending: { leadInMs: 40 } } }, model);
    assert.deepEqual(recipe.setDeviceCommand(own, 'd1', 'VolumeUp', 'original').document, document, model);
    // A command the definition lacks is added by a code, used, and taken away, the key using it settled.
    const added = recipe.setDeviceCommand(document, 'd1', 'Kids', { code: { learned: [9000, 4500], periodNs: 26315 } }).document;
    const kids = {
      name: 'Kids',
      changed: true,
      learned: true,
      removed: false,
    };
    assert.deepEqual(recipe.commands(added, 'd1').at(-1), kids, model);
    const info = { owner: { device: 'd1' }, key: 'Info' } as const;
    const used = recipe.setKey(added, info, { device: 'd1', command: 'Kids' }).document;
    const settled = recipe.setDeviceCommand(used, 'd1', 'Kids', 'removed');
    const kidsAt = {
      kind: 'command',
      device: 'd1',
      command: 'Kids',
    };
    const settledAt = [[{ kind: 'key', ...info }, 'changed'], [kidsAt, 'removed']];

    // The key stays in the map doing nothing, and the command goes with its code: the document before either was
    // added, but for that key. The control is the unused command, which settles nothing but itself.
    assert.deepEqual(settled.effects.map((one) => [one.place, one.effect]), settledAt, model);
    assert.deepEqual(settled.document, recipe.setKey(document, info, { nothing: true }).document, model);
    const unused = recipe.setDeviceCommand(added, 'd1', 'Kids', 'removed');
    assert.deepEqual(unused.effects.map((one) => [one.place, one.effect]), [[kidsAt, 'removed']], model);
    assert.deepEqual(unused.document, document, model);
    // A tuning of a command the device does not have, and the original of one added.
    assert.deepEqual(refused(() => recipe.setDeviceCommand(document, 'd1', 'Dance', { sending: { copies: 2 } })), ['unknown', { kind: 'command', device: 'd1', command: 'Dance' }]);
    assert.deepEqual(refused(() => recipe.setDeviceCommand(added, 'd1', 'Kids', 'original')), ['invalid', { kind: 'command', device: 'd1', command: 'Kids' }]);
  }
});

/**
 * The One's reference with its stated fields, `oneStated`, and five more uses of the KPN's Info, one of each kind a
 * command taken away settles that the reference does not hold yet: its own screen showing it, its power switching it on
 * by it, a tuning of it, and a sequence sending it alone with a key running that sequence.
 */
function oneInfoEverywhere(): Recipe {

  const info = { device: 'd4', command: 'Info' } as const;
  const on = [{ kind: 'send', command: 'Info' }, { kind: 'wait', ms: 500 }] as const;
  const alone = {
    name: 'Info alone',
    steps: [info],
  };
  const guide = {
    owner: { activity: 'a1' },
    key: 'Guide',
  } as const;
  let document = oneStated();

  document = recipe.setScreen(document, { device: 'd4' }, [info, { device: 'd4', command: 'Guide' }]).document;
  document = recipe.setDevice(document, 'd4', { power: { on } }).document;
  document = recipe.setDeviceCommand(document, 'd4', 'Info', { sending: { copies: 2 } }).document;
  document = recipe.addSequence(document, 'a1', alone).document;

  // The reference's Radio is s1 and Zappen s2, so Info alone is s3.
  return recipe.setKey(document, guide, { sequence: 's3' }).document;

}

/**
 * Where taking the KPN's Info away settles something on `oneInfoEverywhere`, written out by hand from what that document
 * holds rather than from the toolkit's walk: the KPN's own screen entry and the step of its power; Zappen, which keeps
 * its ChannelUp, and Info alone, which goes, the Guide key running it staying and doing nothing; the first step at TV
 * kijken's start; the tuning; and the keys sending it, the KPN's own Info and Plasma kijken's, each in the walk's place
 * and doing nothing now, TV kijken's Info being a person's choice of a sequence.
 */
const ONE_INFO_SETTLED_AT: readonly (readonly [Place, string])[] = [
  [{ kind: 'key', owner: { device: 'd4' }, key: 'Info' }, 'changed'],
  [{ kind: 'screen-item', owner: { device: 'd4' }, item: 0 }, 'removed'],
  [{ kind: 'command', device: 'd4', command: 'Info' }, 'changed'],
  [{ kind: 'sequence', sequence: 's2' }, 'changed'],
  [{ kind: 'sequence', sequence: 's3' }, 'removed'],
  [{ kind: 'key', owner: { activity: 'a1' }, key: 'Guide' }, 'changed'],
  [{ kind: 'step', activity: 'a1', when: 'start', step: 0 }, 'removed'],
  [{ kind: 'key', owner: { activity: 'a5' }, key: 'Info' }, 'changed'],
  [{ kind: 'command', device: 'd4', command: 'Info' }, 'removed'],
];

test('on the One a command of the definition taken away settles every place that sent it, each an effect, as a removal of the device settles its commands', () => {
  const document = oneInfoEverywhere();
  const change = kept(document, () => recipe.setDeviceCommand(document, 'd4', 'Info', 'removed'));
  assert.deepEqual(change.effects.map((one) => [one.place, one.effect]), ONE_INFO_SETTLED_AT);
  assert.ok(change.effects.every((one) => one.message.length > 0));
  // The mark alone, the tuning gone with it, and the definition as it came.
  const kpn = change.document.devices.find((one) => one.id === 'd4')!;
  assert.deepEqual(kpn.commands, { Info: { removed: true } });
  assert.deepEqual(kpn.definition, document.devices.find((one) => one.id === 'd4')!.definition);
  // What stays is what did not send it: the wait of the power, Guide on the KPN's screen, Zappen's other steps, the
  // rest of the start; and Info alone is gone with every place that ran it.
  assert.deepEqual(kpn.power?.on, [{ kind: 'wait', ms: 500 }]);
  assert.deepEqual(kpn.screen, [{ device: 'KPN', command: 'Guide' }]);
  const watch = change.document.activities[0]!;
  const zappen = [{ device: 'KPN', command: 'ChannelUp' }, { pause: 3 }];
  assert.deepEqual(watch.sequences?.map((one) => [one.name, one.steps]), [['Zappen', zappen]]);
  assert.deepEqual(watch.start, [{ pause: 5 }, { device: 'KPN', channel: '07' }]);
  // The key that ran Info alone stays in the map, doing nothing.
  assert.deepEqual(watch.keys?.find((one) => one.key === 'Guide')?.action, { nothing: true });
  // The command is named nowhere: no use of it is left for the check to find.
  assert.deepEqual(JSON.stringify(change.document).match(/"device":"KPN","command":"Info"/g), null);
  assert.ok((JSON.stringify(document).match(/"device":"KPN","command":"Info"/g) ?? []).length > 0);
});

/**
 * The Harmony One's reference with a command the document adds, a learned Kids on the KPN, sent from every place a
 * person can choose a command: the KPN's own Info key and its own screen, its power on, the first step at TV kijken's
 * start, a sequence sending it alone with the Guide key running it, and a sequence sending it beside ChannelUp.
 */
function oneKidsEverywhere(): Recipe {

  const kids = { device: 'd4', command: 'Kids' } as const;
  const learned = [9000, 4500];
  const on = [{ kind: 'send', command: 'Kids' }, { kind: 'wait', ms: 500 }] as const;
  const mixed = {
    name: 'Mixed',
    steps: [{ device: 'd4', command: 'ChannelUp' }, kids],
  };
  let document = oneTest();

  document = recipe.setDeviceCommand(document, 'd4', 'Kids', { code: { learned, periodNs: 26315 } }).document;
  document = recipe.setScreen(document, { device: 'd4' }, [kids, { device: 'd4', command: 'Guide' }]).document;
  document = recipe.setDevice(document, 'd4', { power: { on } }).document;
  document = recipe.setKey(document, { owner: { device: 'd4' }, key: 'Info' }, kids).document;
  document = recipe.setActivity(document, 'a1', { start: [kids, { pause: 5 }] }).document;
  document = recipe.addSequence(document, 'a1', { name: 'Kids alone', steps: [kids] }).document;
  document = recipe.addSequence(document, 'a1', mixed).document;

  // The reference's Radio is s1, so Kids alone is s2 and Mixed s3.
  return recipe.setKey(document, { owner: { activity: 'a1' }, key: 'Guide' }, { sequence: 's2' }).document;

}

/**
 * Where taking the KPN's Kids away settles something on `oneKidsEverywhere`, written out by hand from what that
 * document holds rather than from the toolkit's walk: the KPN's own Info key and screen entry, the step of its power,
 * Kids alone going with the Guide key running it, Mixed keeping its ChannelUp, the first step at TV kijken's start,
 * and last the command itself with its code. No press is said beside these: the two keys that sent it are said above,
 * and no default named a command the definition does not have.
 */
const ONE_KIDS_SETTLED_AT: readonly (readonly [Place, string])[] = [
  [{ kind: 'key', owner: { device: 'd4' }, key: 'Info' }, 'changed'],
  [{ kind: 'screen-item', owner: { device: 'd4' }, item: 0 }, 'removed'],
  [{ kind: 'command', device: 'd4', command: 'Kids' }, 'changed'],
  [{ kind: 'sequence', sequence: 's2' }, 'removed'],
  [{ kind: 'key', owner: { activity: 'a1' }, key: 'Guide' }, 'changed'],
  [{ kind: 'sequence', sequence: 's3' }, 'changed'],
  [{ kind: 'step', activity: 'a1', when: 'start', step: 0 }, 'removed'],
  [{ kind: 'command', device: 'd4', command: 'Kids' }, 'removed'],
];

test('on the One a command the document added is taken away as one of the definition is, every place that sent it settled, and leaves no mark', () => {
  const document = oneKidsEverywhere();
  const change = kept(document, () => recipe.setDeviceCommand(document, 'd4', 'Kids', 'removed'));
  const kpn = change.document.devices.find((one) => one.id === 'd4')!;
  const watch = change.document.activities[0]!;
  const sequences = watch.sequences?.map((one) => [one.name, one.steps]);

  assert.deepEqual(change.effects.map((one) => [one.place, one.effect]), ONE_KIDS_SETTLED_AT);
  assert.ok(change.effects.every((one) => one.message.length > 0));

  // The command gone whole, no mark left, since there is no definition to mark it against, and the definition as it
  // came; what stays is what did not send it.
  assert.equal(kpn.commands, undefined);
  assert.deepEqual(kpn.definition, document.devices.find((one) => one.id === 'd4')!.definition);
  assert.deepEqual(kpn.power?.on, [{ kind: 'wait', ms: 500 }]);
  assert.deepEqual(kpn.screen, [{ device: 'KPN', command: 'Guide' }]);
  assert.deepEqual(sequences, [['Mixed', [{ device: 'KPN', command: 'ChannelUp' }]]]);
  assert.deepEqual(watch.start, [{ pause: 5 }]);
  // The key that ran the sequence gone with it stays in the map, doing nothing.
  assert.deepEqual(watch.keys?.find((one) => one.key === 'Guide')?.action, { nothing: true });

  // Named nowhere afterwards, so the check finds nothing that names it; the control is the document before.
  assert.equal(JSON.stringify(change.document).includes('Kids'), false);
  assert.ok(JSON.stringify(document).includes('Kids'));
  const unknown = recipe
    .check(change.document)
    .filter((one) => one.code === 'unknown-command');
  assert.deepEqual(unknown, []);

  // No activity is marked, as with a command of the definition.
  assert.deepEqual(change.document.activities.filter((one) => one.attention !== undefined), []);
});

test('on the One a command of the definition taken away marks no activity as needing attention, where removing its device marks each that used it', () => {
  const document = oneInfoEverywhere();
  const marked = (d: Recipe): string[] => d.activities
    .filter((one) => one.attention !== undefined)
    .map((one) => one.id!);
  const using = document.activities
    .filter((one) => one.devices.some((used) => used.device === 'KPN'))
    .map((one) => one.id!);

  // The control: the document holds no mark, and removing the KPN marks every activity that used it, so the count
  // below can tell a mark from none.
  assert.deepEqual(marked(document), []);
  assert.ok(using.length > 0);
  assert.deepEqual(marked(recipe.remove(document, { device: 'd4' }).document), using);

  const change = recipe.setDeviceCommand(
    document,
    'd4',
    'Info',
    'removed',
  );

  assert.deepEqual(marked(change.document), []);
  assert.equal(change.effects.some((one) => one.place.kind === 'attention'), false);
});

/**
 * A command a list of the definition's own sends, the LG TV's PowerOn, which its definition's power sends when it
 * switches the television on. The definition is left as it came, so taking the command away cannot take that step
 * out: the change says it and the check lists it. The control is the same change after the person states a power on
 * of their own, an empty one, over the definition's: then the definition's list is not sent, and neither says a word.
 */
test('on both references a list of the definition\'s own that sends a command taken away is said and listed, and not once the person states that list', () => {
  for (const [model, make] of [['Harmony One', oneTest], ['Harmony Touch', touchTest]] as const) {
    const document = make();
    const at: Place = {
      kind: 'command',
      device: 'd1',
      command: 'PowerOn',
    };
    const message = 'LG TV\'s definition sends PowerOn in its power on, and PowerOn is taken away';
    const said = (change: Change): string[] => change.effects
      .filter((one) => one.effect === 'missing')
      .map((one) => JSON.stringify([one.place, one.message]));
    const listed = (d: Recipe): string[] => recipe
      .check(d)
      .filter((one) => one.code === 'unknown-command')
      .map((one) => JSON.stringify([one.place, one.message]));

    assert.equal(document.devices[0]!.name, 'LG TV', model);
    assert.deepEqual(listed(document), [], model);

    const gone = recipe.setDeviceCommand(
      document,
      'd1',
      'PowerOn',
      'removed',
    );

    assert.deepEqual(said(gone), [JSON.stringify([at, message])], model);
    assert.deepEqual(listed(gone.document), [JSON.stringify([at, message])], model);

    const own = recipe.setDevice(document, 'd1', { power: { on: [] } }).document;
    const theirs = recipe.setDeviceCommand(
      own,
      'd1',
      'PowerOn',
      'removed',
    );

    assert.deepEqual(said(theirs), [], model);
    assert.deepEqual(listed(theirs.document), [], model);
  }
});

test('on both references a command taken away is offered by no key, listed as taken away, built on the Harmony One and refused by the Touch\'s build in the check\'s words, kept through a refresh and given back by original', () => {
  const kpns = [['Harmony One', oneTest, 'd4'], ['Harmony Touch', touchTest, 'd5']] as const;
  for (const [model, make, id] of kpns) {
    const document = make();
    const users = document.activities
      .filter((one) => one.devices.some((used) => used.device === 'KPN'))
      .map((one): Owner => ({ activity: one.id! }));
    const owners: Owner[] = [{ device: id }, ...users];
    const sending = (d: Recipe, command: string): number => owners
      .flatMap((owner) => recipe.keys(d, owner))
      .flatMap((one) => one.presses)
      .filter((one) => 'device' in one.action && one.action.device === id && one.action.command === command)
      .length;
    const shown = (d: Recipe, command: string): number => recipe
      .screen(d, { device: id })
      .items
      .filter((one) => 'command' in one && one.command === command)
      .length;
    const removedNames = (d: Recipe): string[] => recipe
      .commands(d, id)
      .filter((one) => one.removed)
      .map((one) => one.name)
      .sort();
    const info = {
      kind: 'command',
      device: id,
      command: 'Info',
    };

    // The control for each count: the defaults offer Info on a key of each owner, and Teletext on the KPN's screen.
    assert.deepEqual([sending(document, 'Info'), shown(document, 'Teletext')], [owners.length, 1], model);
    const gone = kept(document, () => recipe.setDeviceCommand(document, id, 'Info', 'removed')).document;
    const both = recipe.setDeviceCommand(gone, id, 'Teletext', 'removed').document;
    assert.deepEqual([sending(both, 'Info'), shown(both, 'Teletext')], [0, 0], model);

    // Both still listed, marked, so an application can offer them back; the control is the list before, marking none.
    assert.deepEqual(removedNames(both), ['Info', 'Teletext'], model);
    assert.deepEqual(removedNames(document), [], model);
    assert.equal(recipe.commands(both, id).length, recipe.commands(document, id).length, model);

    // Taken away again, nothing changes.
    assert.deepEqual(recipe.setDeviceCommand(gone, id, 'Info', 'removed'), { document: gone, effects: [] }, model);

    // A key given it is refused as taken away; a tuning of it too; a code of its own gives it back with that code.
    const keyed = refused(() => recipe.setKey(
      gone,
      { owner: { device: id }, key: 'Info' },
      { device: id, command: 'Info' },
    ));
    assert.deepEqual(keyed, ['unknown', info], model);
    const tuned = refused(() => recipe.setDeviceCommand(
      gone,
      id,
      'Info',
      { sending: { copies: 2 } },
    ));
    assert.deepEqual(tuned, ['unknown', info], model);
    const code = { keycode: 'NEC1:4:0:12' };
    const coded = recipe.setDeviceCommand(
      gone,
      id,
      'Info',
      { code },
    );
    assert.deepEqual(coded.document.devices.find((one) => one.id === id)!.commands, { Info: { code } }, model);

    // The Harmony One's build leaves it out, so the check lists nothing of it, `commandtakenaway.test.ts`; the
    // Touch's refuses it as not built, in the words the check lists it in. The control is the document before, which
    // states no field its build does not read.
    const where = 'the device KPN\'s command Info, taken away';
    const built = model === 'Harmony One';
    assert.deepEqual(unbuiltFields(document), [], model);
    assert.deepEqual(unbuiltFields(gone).map((one) => one.where), built ? [] : [where], model);
    if (!built) {
      assert.throws(
        () => buildFromRecipe(gone, { builtAt: '2026-11-18T12:00:00' }),
        notBuilt(`buildFromRecipe for ${where}`),
        model,
      );
    }
    const listed = recipe
      .check(gone)
      .filter((one) => one.message.includes('taken away'))
      .map((one) => [one.code, one.place, one.message]);
    const words = `the document states ${where}, which the ${model}'s build does not read yet`;
    // Not built, at the command taken away and not at its device as a whole.
    assert.deepEqual(listed, built ? [] : [['not-built', { kind: 'command', device: id, command: 'Info' }, words]], model);
    assert.deepEqual(recipe.check(gone).filter((one) => one.code === 'unknown-command'), [], model);

    // Fetched again it stays taken away; fetched without it, the mark names nothing, which is said and listed.
    const again = recipe.refreshDevice(gone, id, fetched(document, 'KPN'));
    const againCommands = again.document.devices.find((one) => one.id === id)!.commands;
    assert.deepEqual([again.effects, againCommands], [[], { Info: { removed: true } }], model);
    const without = fetched(document, 'KPN');
    const lackingInfo = {
      ...without,
      definition: {
        ...without.definition,
        commands: without.definition.commands.filter((one) => one.name !== 'Info'),
      },
    };
    const lacking = recipe.refreshDevice(gone, id, lackingInfo);
    const unknownCommands = recipe
      .check(lacking.document)
      .filter((one) => one.code === 'unknown-command')
      .map((one) => one.place);
    assert.deepEqual(lacking.effects.map((one) => [one.place, one.effect]), [[info, 'missing']], model);
    assert.deepEqual(unknownCommands, [info], model);

    // Given back, the document holds no mark, and its keys stay doing nothing until the person resets them, when each
    // owner's map offers it again.
    const back = recipe.setDeviceCommand(gone, id, 'Info', 'original').document;
    assert.equal(back.devices.find((one) => one.id === id)!.commands?.['Info'], undefined, model);
    assert.equal(sending(back, 'Info'), 0, model);
    const reset = owners.reduce((d, owner) => recipe.resetKeys(d, owner).document, back);
    assert.equal(sending(reset, 'Info'), owners.length, model);
  }
});

test('on both references a definition fetched again replaces the definition alone and reports every choice naming a command it lacks, which check then lists', () => {
  for (const [model, document, id, gone] of [['Harmony One', oneStated(), 'd4', ['Info', 'Teletext']], ['Harmony Touch', touchTest(), 'd5', ['Info', 'Teletext']]] as const) {
    const name = document.devices.find((one) => one.id === id)!.name;
    const same = fetched(document, name);
    // The control: the same definition again reports nothing and changes nothing but where it came from, which the
    // references, written before definitions recorded it, did not say and the device fetched now does.
    const again = kept(document, () => recipe.refreshDevice(document, id, same));
    const withSource = (one: Recipe['devices'][number]): Recipe['devices'][number] => ({
      ...one,
      definition: {
        ...one.definition!,
        source: 'test',
      },
    });
    const sourced = {
      ...document,
      devices: document.devices.map((one) => (one.id === id ? withSource(one) : one)),
    };
    assert.deepEqual([again.effects, again.document], [[], sourced], model);
    const fewer: CarriedDevice = { ...same, definition: { ...same.definition, commands: same.definition.commands.filter((one) => !(gone as readonly string[]).includes(one.name)) } };
    const change = kept(document, () => recipe.refreshDevice(document, id, fewer));
    // Every other field of the device stays, a stated timing and channel tuning among them.
    const { definition: _was, ...before } = document.devices.find((one) => one.id === id)!;
    const { definition: now, ...after } = change.document.devices.find((one) => one.id === id)!;
    assert.deepEqual(after, before, model);
    assert.deepEqual(now, { ...fewer.definition, source: 'test' }, model);
    assert.deepEqual(change.document.activities, document.activities, model);
    // What is reported is what the check now lists, place for place.
    // The keys the reference's whole maps state sending Info are among them: the KPN's own Info and an activity's.
    assert.equal(change.effects.length, ({ 'Harmony One': 6, 'Harmony Touch': 4 } as Record<string, number>)[model], `${model}: ${JSON.stringify(change.effects)}`);
    assert.ok(change.effects.every((one) => one.effect === 'missing'), model);
    const listed = recipe.check(change.document).filter((one) => one.code === 'unknown-command').map((one) => one.place);
    assert.deepEqual(new Set(listed.map((one) => JSON.stringify(one))), new Set(change.effects.map((one) => JSON.stringify(one.place))), model);
    // Another catalogue entry is another device.
    assert.deepEqual(refused(() => recipe.refreshDevice(document, id, { ...same, entry: 'Made/Else' })), ['invalid', { kind: 'device', device: id }]);
  }
});

// ---------------------------------------------------------------------------------------------------
// Sequences, an activity's own members, and the settings
// ---------------------------------------------------------------------------------------------------

test('on both references a sequence is added to an activity under the next id, listed with it, and refused with a command its device lacks; a step to a device its activity does not use is written, and the Touch\'s check lists it', () => {
  for (const [model, make] of BOTH) {
    const document = make();
    const before = recipe.sequences(document);
    const highest = Math.max(0, ...before.map((one) => Number(one.id.slice(1))));
    const added = kept(document, () => recipe.addSequence(document, 'a1', { name: 'Late film', steps: [{ device: 'd1', command: 'Mute' }, { pause: 20 }, { device: 'd1', command: 'Mute' }] })).document;
    const id = `s${highest + 1}`;
    assert.deepEqual(recipe.sequences(added).find((one) => one.id === id), {
      id, activity: 'a1', name: 'Late film', steps: [{ device: 'd1', command: 'Mute' }, { pause: 20 }, { device: 'd1', command: 'Mute' }],
    }, model);
    const place = { kind: 'activity', activity: 'a1' };
    // A step to a device the activity does not use is written on both, as a screen entry sending to one is: the Harmony
    // One sends it, and the Harmony Touch's check lists it at the step, since its family keeps the activity's devices.
    const unused = document.devices.find((one) => !document.activities[0]!.devices.some((used) => used.device === one.name))!.id!;
    const command = recipe.commands(document, unused)[0]!.name;
    const outside = kept(document, () => recipe.addSequence(document, 'a1', { name: 'X', steps: [{ device: unused, command }] })).document;
    const listed = recipe
      .check(outside)
      .filter((one) => one.code === 'not-on-this-model' && one.place.kind === 'sequence-step')
      .map((one) => one.place);
    assert.deepEqual(listed, model === 'Harmony Touch' ? [{ kind: 'sequence-step', sequence: id, step: 0 }] : [], model);
    assert.deepEqual(refused(() => recipe.addSequence(document, 'a1', { name: 'X', steps: [{ device: 'd1', command: 'Dance' }] })), ['unknown', { kind: 'command', device: 'd1', command: 'Dance' }]);
    assert.deepEqual(refused(() => recipe.addSequence(document, 'a1', { name: 'X', steps: [{ pause: 5 }] })), ['invalid', place]);
    assert.deepEqual(refused(() => recipe.addSequence(added, 'a1', { name: 'Late film', steps: [{ device: 'd1', command: 'Mute' }] })), ['invalid', place]);
    // Its steps changed whole, and the control: a sequence nothing runs is used by nothing.
    assert.deepEqual(recipe.sequences(recipe.setSequence(added, id, { steps: [{ device: 'd1', command: 'VolumeUp' }] }).document).find((one) => one.id === id)!.steps, [{ device: 'd1', command: 'VolumeUp' }]);
    assert.deepEqual(recipe.uses(added, { sequence: id }), []);
  }
});

test('on both references an activity\'s power order and extra steps are set and given back, and the mark showing the favourites moves only when another activity is given it', () => {
  for (const [model, make] of BOTH) {
    const document = make();
    const a1 = document.activities[0]!;
    const ids = a1.devices.map((used) => document.devices.find((one) => one.name === used.device)!.id!);
    // The opening screen, a word each family names; the next test holds the words.
    const opens = model === 'Harmony Touch' ? { opensOn: 'Gesturepad' } : { opensOn: 'Devices' };
    const change = kept(document, () => recipe.setActivity(document, 'a1', {
      ...opens, powerOrder: [...ids].reverse(), favourites: true,
      start: [{ device: ids[0]!, command: 'Mute' }, { pause: 5 }, { device: ids[0]!, channel: '07' }], end: [{ device: ids[0]!, command: 'Mute' }],
    }));
    const set = change.document.activities[0]!;
    assert.deepEqual([set.opensOn, set.favourites, set.powerOrder], [opens.opensOn, true, [...a1.devices.map((one) => one.device)].reverse()], model);
    assert.deepEqual(set.start, [{ device: a1.devices[0]!.device, command: 'Mute' }, { pause: 5 }, { device: a1.devices[0]!.device, channel: '07' }], model);
    // Another activity taking the favourites takes them off this one, which is reported.
    const moved = recipe.setActivity(change.document, 'a2', { favourites: true });
    assert.deepEqual([moved.document.activities[0]!.favourites, moved.document.activities[1]!.favourites], [undefined, true], model);
    assert.deepEqual(moved.effects.map((one) => [one.place, one.effect]), [[{ kind: 'activity', activity: 'a1' }, 'changed']], model);
    // Each given back, the document is the one before; an empty list of steps is none, as the default is.
    const back = recipe.setActivity(change.document, 'a1', {
      opensOn: a1.opensOn ?? 'default', powerOrder: 'default', favourites: a1.favourites ?? 'default', start: [], end: 'default',
    }).document;
    assert.deepEqual(back, document, model);
    // A power order that misses a device is refused; a step to a device the activity does not use is written, and the
    // Harmony Touch's check lists it at the activity, since its family keeps the activity's devices.
    assert.deepEqual(refused(() => recipe.setActivity(document, 'a1', { powerOrder: [ids[0]!] })), ['invalid', { kind: 'activity', activity: 'a1' }]);
    const unused = document.devices.find((one) => !a1.devices.some((used) => used.device === one.name))!.id!;
    const command = recipe.commands(document, unused)[0]!.name;
    const outside = kept(document, () => recipe.setActivity(document, 'a1', { start: [{ device: unused, command }] })).document;
    const listed = recipe
      .check(outside)
      .filter((one) => one.code === 'not-on-this-model' && /start step 1 sends to/.test(one.message))
      .map((one) => one.place);
    assert.deepEqual(listed, model === 'Harmony Touch' ? [{ kind: 'activity', activity: 'a1' }] : [], model);
  }
});

test('an activity\'s devices changed take its power order along, and a step still sending to a device it no longer uses stays, which the Touch\'s check lists where the step is', () => {
  const document = touchTest();
  // Watch a Blu-ray: the LG TV, the Blu-ray and the Denon, with a sequence sending to the Blu-ray.
  const ordered = recipe.setActivity(document, 'a2', { powerOrder: ['d3', 'd2', 'd1'] }).document;
  const changed = recipe.setActivity(ordered, 'a2', { devices: [{ device: 'd3', roles: ['PlayMovie'] }, { device: 'd1', roles: ['Display'] }, { device: 'd4', roles: [] }] }).document;
  assert.deepEqual(changed.activities[1]!.powerOrder, ['Blu-ray', 'LG TV', 'Plex']);
  // The Blu-ray dropped while the sequence still sends to it, at its first and third step: the steps are a person's
  // and stay, and the Harmony Touch, whose family keeps a step to the activity's devices, has each listed where it is.
  const dropped = recipe.setActivity(document, 'a2', { devices: [{ device: 'd1', roles: ['Display'] }] }).document;
  assert.deepEqual(dropped.activities[1]!.sequences, document.activities[1]!.sequences);
  const listed = recipe
    .check(dropped)
    .filter((one) => one.code === 'not-on-this-model' && one.place.kind === 'sequence-step')
    .map((one) => one.place);
  assert.deepEqual(listed, [{ kind: 'sequence-step', sequence: 's1', step: 0 }, { kind: 'sequence-step', sequence: 's1', step: 2 }]);
});

test('on both references the remote\'s settings are set by name and given back, and a name no record can hold is refused', () => {
  // A setting of each model's own, how long its screen stays lit: the One's light, the Touch's timeout.
  const lit: Readonly<Record<string, string>> = { 'Harmony One': 'GlowTime', 'Harmony Touch': 'ScreenTimeout' };
  for (const [model, make] of BOTH) {
    const document = make();
    const name = lit[model]!;
    const set = kept(document, () => recipe.setSetting(document, name, 30)).document;
    assert.equal(set.settings![name], 30, model);
    assert.deepEqual(recipe.setSetting(set, name, document.settings?.[name] ?? 'default').document, document, model);
    assert.deepEqual(refused(() => recipe.setSetting(document, '__proto__', 1)), ['invalid', { kind: 'setting', setting: '__proto__' }]);
  }
});

// ---------------------------------------------------------------------------------------------------
// The check against a device's commands, and plain data
// ---------------------------------------------------------------------------------------------------

test('the check lists a step and an entry naming a command their device lacks, from the definition carried or the archive given, and nothing where neither says', () => {
  const json = copy(oneStated()) as Json;
  json.activities[0].start[0].command = 'Dance';
  json.activities[0].sequences[0].steps[0].command = 'Dance';
  const damaged = recipe.open(json);
  const unknown = (problems: ReturnType<typeof recipe.check>) => problems.filter((one) => one.code === 'unknown-command').map((one) => one.place);
  assert.deepEqual(unknown(recipe.check(damaged)), [{ kind: 'sequence-step', sequence: 's2', step: 0 }, { kind: 'step', activity: 'a1', when: 'start', step: 0 }]);
  // The control: the document as it was lists none.
  assert.deepEqual(unknown(recipe.check(oneStated())), []);
  // With the KPN's definition taken out nothing says which commands it has, until an archive serving it is given.
  const definition = json.devices[3].definition;
  delete json.devices[3].definition;
  const bare = recipe.open(json);
  assert.deepEqual(unknown(recipe.check(bare)), []);
  const archive: CatalogueSource = carriedCatalogue({ model: json.model, devices: [{ ...json.devices[3], definition }], activities: [], protocols: json.protocols })!;
  assert.deepEqual(unknown(recipe.check(bare, { archive })), [{ kind: 'sequence-step', sequence: 's2', step: 0 }, { kind: 'step', activity: 'a1', when: 'start', step: 0 }]);
});

test('a document a change returns shares nothing with the one given or with what a caller passed in', () => {
  for (const [model, make] of BOTH) {
    const document = make();
    const tv = fetched(document, document.devices[0]!.name);
    const added = recipe.addDevice(document, { name: 'Second', device: tv }).document;
    const commands = added.devices.at(-1)!.definition!.commands.length;
    // What the caller passed in, changed afterwards, is not seen in the document.
    (tv.definition.commands as unknown[]).length = 0;
    assert.equal(added.devices.at(-1)!.definition!.commands.length, commands, model);
    // The document returned, changed, is not seen in the one given, nor the other way round.
    (added.devices[0]!.definition!.commands as unknown[]).length = 0;
    assert.ok(document.devices[0]!.definition!.commands.length > 0, model);
    const renamed = recipe.setDevice(document, 'd2', { name: 'Other' }).document;
    (document.activities[0]!.devices as unknown[]).length = 0;
    assert.ok(renamed.activities[0]!.devices.length > 0, model);
  }
  // And the control: an object shared on purpose is seen through both names, so the checks above can fail.
  const shared = { list: [1] };
  const twice = [shared, shared];
  twice[0]!.list.length = 0;
  assert.equal(twice[1]!.list.length, 0);
});

test('every change refuses a document that did not come through open, which a sequence without its id is', () => {
  const json = copy(touchTest()) as Json;
  delete json.activities[1].sequences[0].id;
  const read = readRecipe(json);
  assert.throws(() => recipe.setDevice(read, 'd1', { name: 'X' }), (error: unknown) => error instanceof RecipeError && /sequence Test Sequence has no id/.test(error.message));
  // The control: opened, it is given one, past the highest the document holds.
  assert.equal(recipe.open(json).activities[1]!.sequences![0]!.id, 's1');
});

test('opening a document that records the highest ids gives a device without an id the next number and records it, so it opens again', () => {
  const json = copy(oneTest()) as Json;
  json.highestIds = { device: 9 };
  delete json.devices[6].id;
  const opened = recipe.open(json);
  assert.deepEqual([opened.devices[6]!.id, opened.highestIds], ['d10', { device: 10 }]);
  assert.deepEqual(recipe.open(copy(opened)), opened);
  // The control: a document recording nothing gives the number after the highest id it holds, and records nothing.
  delete json.highestIds;
  assert.deepEqual([recipe.open(json).devices[6]!.id, recipe.open(json).highestIds], ['d7', undefined]);
});

// ---------------------------------------------------------------------------------------------------
// What a model lacks, a model no family serves, and what a caller passes
// ---------------------------------------------------------------------------------------------------

test('the screen an activity opens on is held to the words the Touch\'s, the One\'s and the 650\'s families name, which are the words their builds take, and not on the 300', () => {
  const touch = touchTest();
  const words = TOUCH_MAPS.openingScreens!;
  for (const word of words) {
    const set = kept(touch, () => recipe.setActivity(touch, 'a1', { opensOn: word })).document;
    assert.equal(set.activities[0]!.opensOn, word);
    // The closure: the Touch's build takes each word the toolkit takes.
    assert.doesNotThrow(() => touchSetupOfDocument(set, carriedCatalogue(set)!), word);
  }
  // A word the family does not name is not on this model at the change, and the build refuses it too.
  assert.deepEqual(refused(() => recipe.setActivity(touch, 'a1', { opensOn: 'Dance' })), ['not-on-this-model', { kind: 'activity', activity: 'a1' }]);
  const json = copy(touch) as Json;
  json.activities[0].opensOn = 'Dance';
  const written = recipe.open(json);
  assert.throws(() => touchSetupOfDocument(written, carriedCatalogue(written)!), /opens on Dance/);
  // The check lists the hand written word where the activity is; the control, a word the family names, lists nothing.
  const listed = recipe.check(written).filter((one) => one.place.kind === 'activity');
  assert.deepEqual(listed.map((one) => [one.code, one.place]), [['not-on-this-model', { kind: 'activity', activity: 'a1' }]]);
  json.activities[0].opensOn = words[0];
  assert.deepEqual(recipe.check(recipe.open(json)), []);
  // The One's family names its working screen and its device list, which are taken; its favourites page, which its
  // build does not open an activity on yet, is not built rather than refused; a word of the Touch's is not on this model.
  for (const word of ['Commands', 'Devices']) {
    assert.equal(kept(oneTest(), () => recipe.setActivity(oneTest(), 'a1', { opensOn: word })).document.activities[0]!.opensOn, word);
  }
  assert.throws(() => recipe.setActivity(oneTest(), 'a1', { opensOn: 'Favorites' }),
    notBuilt('recipe.setActivity for a Harmony One\'s activity opening on Favorites'));
  assert.deepEqual(refused(() => recipe.setActivity(oneTest(), 'a1', { opensOn: 'Gesturepad' })), ['not-on-this-model', { kind: 'activity', activity: 'a1' }]);
  // The Harmony 650's family names the same two, and its favourites page alike; a word of the Touch's is not on it.
  const h650 = recipe.open(JSON.parse(readFileSync(new URL('h650-test.json', REFERENCES), 'utf8')));
  for (const word of ['Commands', 'Devices']) {
    assert.equal(kept(h650, () => recipe.setActivity(h650, 'a1', { opensOn: word })).document.activities[0]!.opensOn, word);
  }
  assert.throws(() => recipe.setActivity(h650, 'a1', { opensOn: 'Favorites' }),
    notBuilt('recipe.setActivity for a Harmony 650\'s activity opening on Favorites'));
  assert.deepEqual(refused(() => recipe.setActivity(h650, 'a1', { opensOn: 'Gesturepad' })), ['not-on-this-model', { kind: 'activity', activity: 'a1' }]);
  // A model without a screen opens an activity on none: not on this model, whatever the word.
  const tv = fetched(oneTest(), 'LG TV');
  let none = recipe.addDevice(recipe.create({ name: 'Harmony 300' }), { name: 'Television', device: tv }).document;
  none = recipe.addActivity(none, { name: 'Watch', type: 'WatchTV', devices: [{ device: 'd1', roles: ['Display'] }] }).document;
  assert.deepEqual(refused(() => recipe.setActivity(none, 'a1', { opensOn: 'Commands' })), ['not-on-this-model', { kind: 'activity', activity: 'a1' }]);
});

test('a device key is the Harmony 300\'s and 350\'s alone: not on this model on the One at the change and in the check, taken on the 350', () => {
  const one = oneTest();
  assert.deepEqual(refused(() => recipe.setDevice(one, 'd1', { deviceKey: { place: 0 } })), ['not-on-this-model', { kind: 'device', device: 'd1' }]);
  // Given back is always taken, so a document holding one can be put right.
  assert.equal(refused(() => recipe.setDevice(one, 'd1', { deviceKey: 'none' })), undefined);
  const json = copy(one) as Json;
  json.devices[0].key = { place: 0 };
  const said = recipe.check(recipe.open(json)).filter((p) => p.place.kind === 'device' && p.code === 'not-on-this-model');
  assert.deepEqual(said.map((p) => p.place), [{ kind: 'device', device: 'd1' }]);
  assert.match(said[0]!.message, /a Harmony One has no device keys/);
  // The control: the 350 takes one, and its check lists nothing for it.
  const tv = fetched(one, 'LG TV');
  const keyed = recipe.setDevice(recipe.addDevice(recipe.create({ name: 'Harmony 350' }), { name: 'Television', device: tv }).document, 'd1', { deviceKey: { place: 2 } }).document;
  assert.deepEqual(keyed.devices[0]!.key, { place: 2 });
  assert.deepEqual(recipe.check(keyed).filter((p) => p.place.kind === 'device' && p.code === 'not-on-this-model'), []);
});

test('a document of the Harmony 525 or 515, which no family serves, answers not built from every call that needs the family, the same kind each time, and a rename is still taken', () => {
  const json = copy(oneTest()) as Json;
  for (const name of ['Harmony 525', 'Harmony 515']) {
    json.model = { name };
    const document = recipe.open(json);
    const tv = fetched(document, 'LG TV');
    const calls: [string, () => unknown][] = [
      ['recipe.setKey', () => recipe.setKey(document, { owner: { activity: 'a1' }, key: 'Info' }, { nothing: true })],
      ['recipe.setScreen', () => recipe.setScreen(document, { activity: 'a1' }, [])],
      ['recipe.addDevice', () => recipe.addDevice(document, { name: 'Second', device: tv })],
      ['recipe.addActivity', () => recipe.addActivity(document, { name: 'Again', type: 'Custom', devices: [] })],
      ['recipe.keyNames', () => recipe.keyNames(document)],
      ['recipe.key', () => recipe.key(document, { owner: { activity: 'a1' }, key: 'Info' })],
      ['recipe.check', () => recipe.check(document)],
    ];
    for (const [contract, call] of calls) assert.throws(call, notBuilt(`${contract} for the ${name}`), `${contract} on the ${name}`);
    // The control: a change that needs no family is taken.
    assert.equal(recipe.setDevice(document, 'd1', { name: 'Screen' }).document.devices[0]!.name, 'Screen', name);
  }
  // A model no bench model is named so names no remote, and is refused with the registry's sentence instead.
  json.model = { name: 'Harmony 9999' };
  assert.throws(() => recipe.check(recipe.open(json)), (error: unknown) => error instanceof RecipeError && !(error instanceof NotBuiltError) && /no model is called/.test(error.message));
});

test('removing the activity that shows the favourite channels reports that none shows them now, as uses lists it, and gives them to no other; another activity reports nothing', () => {
  for (const [model, make] of BOTH) {
    const document = recipe.setActivity(make(), 'a1', { favourites: true }).document;
    const places = recipe.uses(document, { activity: 'a1' });
    assert.deepEqual(places, [{ kind: 'document' }], model);
    const change = kept(document, () => recipe.remove(document, { activity: 'a1' }));
    assert.deepEqual(change.effects.map((one) => [one.place, one.effect]), [[{ kind: 'document' }, 'changed']], model);
    assert.match(change.effects[0]!.message, /showed the favourite channels, and no activity shows them now/);
    // No activity left shows them, though one left changes channels: the replaced rule gave them to the
    // first such activity, Plasma kijken on the One and Switch Box on the Touch, which is the control.
    const left = change.document.activities;
    assert.equal(favouritesShownBy(left), -1, model);
    assert.ok(left.some((one) => one.devices.some((used) => used.roles.includes('ChannelChanging'))), model);
    // The control: an activity not holding them is used by nothing and goes with no effect.
    assert.deepEqual(recipe.uses(document, { activity: 'a2' }), [], model);
    assert.deepEqual(recipe.remove(document, { activity: 'a2' }).effects, [], model);
  }
});

test('removing the device an activity changes channels with removes its favourites and the activity\'s mark, says so as uses lists it, and opens the activity on its default screen', () => {
  // The One: TV kijken marked, changing channels with the KPN, whose favourite channels the document states.
  const one = recipe.setActivity(recipe.open({
    ...copy(oneTest()),
    favourites: [{ device: 'KPN', channels: ['1', '07'] }],
  }), 'a1', { favourites: true }).document;
  // The Touch: Watch TV marked, changing channels with the LG TV, and opening on the favourites.
  const touch = touchTest();
  // Per model: the document, the device removed, whether the activity opened on the favourites, and whether the
  // document states the device's channels.
  const cases: readonly (readonly [string, Recipe, string, boolean, boolean])[] = [
    ['Harmony One', one, 'KPN', false, true],
    ['Harmony Touch', touch, 'LG TV', true, false],
  ];
  for (const [model, document, name, opened, channels] of cases) {
    const gone = document.devices.find((device) => device.name === name)!;
    const a1 = { kind: 'activity', activity: 'a1' } as const;
    const change = kept(document, () => recipe.remove(document, { device: gone.id! }));
    const after = change.document.activities[0]!;
    assert.equal(after.favourites, undefined, model);
    assert.equal(after.opensOn, undefined, model);
    assert.equal(change.document.favourites, undefined, model);
    // Said where it happened, and listed by uses at the same places in the same order.
    const said = change.effects
      .filter((effect) => /favourite/.test(effect.message))
      .map((effect) => [effect.place, effect.message]);
    assert.deepEqual(said, [
      ...(channels ? [[{ kind: 'favourite', device: gone.id!, favourite: 0 }, `${name}'s 2 favourite channels go with it`]] : []),
      [a1, `activity ${after.name} showed ${name}'s favourite channels, which go with it, and shows none now`],
      ...(opened ? [[a1, `activity ${after.name} opened on the favourite channels, and opens on its default screen now`]] : []),
    ], model);
    const listed = recipe.uses(document, { device: gone.id! });
    for (const [place] of said) assert.ok(listed.some((one) => JSON.stringify(one) === JSON.stringify(place)), `${model} ${JSON.stringify(place)}`);
    // The control: the replaced rule kept the mark, and the opening screen with it, which the build then refused.
    assert.equal(document.activities[0]!.favourites, true, model);
  }
});

/** An activity's devices as `setActivity` takes them, each device by its id, with the roles `roles` gives by name. */
function choicesOf(
  document: Recipe,
  activity: number,
  roles: Readonly<Record<string, ActivityDeviceChoice['roles']>> = {},
): ActivityDeviceChoice[] {

  const idOf = (name: string): string => document.devices.find((one) => one.name === name)!.id!;
  return document.activities[activity]!.devices.map((used) => ({
    device: idOf(used.device),
    ...(used.input === undefined ? {} : { input: used.input }),
    roles: roles[used.device] ?? (used.roles as ActivityDeviceChoice['roles']),
  }));

}

test('an activity showing the favourite channels whose devices or roles change so that none changes channels shows none: its mark and its Favorites opening screen go, each said, as a removal of the device settles it', () => {
  const touch = touchTest();
  const a1 = { kind: 'activity', activity: 'a1' } as const;
  const said = [
    [a1, 'activity Watch TV showed LG TV\'s favourite channels, and no device of it changes channels now, so it shows none'],
    [a1, 'activity Watch TV opened on the favourite channels, and opens on its default screen now'],
  ];
  // The LG TV's role taken off it, and the LG TV dropped from the activity: either way no device of it changes channels.
  const roleTaken = choicesOf(touch, 0, { 'LG TV': ['Display'] });
  const dropped = choicesOf(touch, 0).filter((one) => one.device !== touch.devices[0]!.id);
  for (const devices of [roleTaken, dropped]) {
    const change = kept(touch, () => recipe.setActivity(touch, 'a1', { devices }));
    const after = change.document.activities[0]!;
    assert.deepEqual([after.favourites, after.opensOn], [undefined, undefined]);
    assert.deepEqual(change.effects.filter((one) => /favourite/.test(one.message)).map((one) => [one.place, one.message]), said);
    // What the removal of the device leaves is what this leaves: a document the check passes.
    assert.deepEqual(recipe.check(change.document).filter((one) => one.severity === 'error'), []);
  }
  // The controls: a change keeping the LG TV changing channels keeps both and says nothing of them; one stating the
  // mark or the opening screen itself keeps what it states.
  const tuned = recipe.setActivity(touch, 'a1', { devices: choicesOf(touch, 0, { 'Denon AV Receiver': ['Volume', 'Display'] }) });
  assert.deepEqual([tuned.document.activities[0]!.favourites, tuned.document.activities[0]!.opensOn], [true, 'Favorites']);
  assert.deepEqual(tuned.effects.filter((one) => /favourite/.test(one.message)), []);
  const stated = recipe.setActivity(touch, 'a1', { devices: roleTaken, favourites: true, opensOn: 'Favorites' });
  assert.deepEqual([stated.document.activities[0]!.favourites, stated.document.activities[0]!.opensOn], [true, 'Favorites']);
  assert.deepEqual(stated.effects.filter((one) => /favourite/.test(one.message)), []);

  // On the One, TV kijken marked and changing channels with the KPN: its mark goes, and the One names no favourites
  // screen to open on.
  const one = recipe.setActivity(oneTest(), 'a1', { favourites: true }).document;
  const kpnTaken = recipe.setActivity(one, 'a1', { devices: choicesOf(one, 0, { KPN: [] }) });
  assert.equal(kpnTaken.document.activities[0]!.favourites, undefined);
  assert.deepEqual(kpnTaken.effects.filter((each) => /favourite/.test(each.message)).map((each) => each.message),
    ['activity TV kijken showed KPN\'s favourite channels, and no device of it changes channels now, so it shows none']);
});

test('a mark on an activity that shows nothing, switched off, goes unsaid as showing the favourite channels: its removal, its device\'s removal and another activity taking the mark say nothing of what it showed', () => {
  for (const [model, make] of BOTH) {
    // Watch TV on the Touch, TV kijken on the One: marked, then switched off, so a build shows the favourites nowhere.
    const marked = recipe.setActivity(make(), 'a1', { favourites: true }).document;
    const off = recipe.setActivity(marked, 'a1', { enabled: false }).document;
    assert.equal(off.activities[0]!.favourites, true, model);
    // Removed, it is no longer said to have shown them.
    assert.deepEqual(recipe.remove(off, { activity: 'a1' }).effects, [], model);
    assert.deepEqual(recipe.uses(off, { activity: 'a1' }), [], model);
    // Its channel changing device removed, nothing is said of a mark that showed nothing, and the mark stays the
    // person's, showing them again once the activity is switched on with a device changing channels.
    const tuner = off.activities[0]!.devices.find((used) => used.roles.includes('ChannelChanging'))!.device;
    const removed = recipe.remove(off, { device: off.devices.find((one) => one.name === tuner)!.id! });
    assert.deepEqual(removed.effects.filter((one) => /favourite/.test(one.message)), [], model);
    assert.equal(removed.document.activities[0]!.favourites, true, model);
    // Another activity taking the mark says the first is no longer marked, not that it no longer shows them.
    const moved = recipe.setActivity(off, 'a2', { favourites: true });
    assert.deepEqual(moved.effects.map((one) => one.message), [`activity ${off.activities[0]!.name} is no longer marked to show the favourite channels, and activity ${off.activities[1]!.name} is`], model);
    // The control: switched on, the same moves say it showed them.
    assert.match(recipe.remove(marked, { activity: 'a1' }).effects[0]!.message, /showed the favourite channels/, model);
    assert.match(recipe.setActivity(marked, 'a2', { favourites: true }).effects[0]!.message, /no longer shows the favourite channels, and activity .* is marked to show them$/, model);
  }
});

test('a key word another model has and this one lacks is not on this model, and a word no model has is unknown, at the change and in the check', () => {
  const one = oneTest();
  const at = (key: string): Place => ({ kind: 'key', owner: { activity: 'a1' }, key });
  assert.deepEqual(refused(() => recipe.setKey(one, { owner: { activity: 'a1' }, key: 'SwipeUp' }, { nothing: true })), ['not-on-this-model', at('SwipeUp')]);
  assert.deepEqual(refused(() => recipe.setKey(one, { owner: { activity: 'a1' }, key: 'Teleport' }, { nothing: true })), ['unknown', at('Teleport')]);
  // The control: a word the One has is taken.
  assert.equal(refused(() => recipe.setKey(one, { owner: { activity: 'a1' }, key: 'Info' }, { nothing: true })), undefined);
  // And the other way round, a key the One has and the Touch lacks.
  const touch = touchTest();
  const missing = recipe.keyNames(one).map((p) => p.key).find((word) => !recipe.keyNames(touch).some((p) => p.key === word))!;
  assert.deepEqual(refused(() => recipe.setKey(touch, { owner: { activity: 'a1' }, key: missing }, { nothing: true })), ['not-on-this-model', at(missing)]);
});

test('what a caller passes is held to its shape: null, a list or a non boolean is refused as invalid rather than thrown as a TypeError', () => {
  for (const [model, make] of SEQUENCED) {
    const document = make();
    const whole = { kind: 'document' };
    assert.deepEqual(refused(() => recipe.setDevice(document, 'd1', null as never)), ['invalid', { kind: 'device', device: 'd1' }], model);
    assert.deepEqual(refused(() => recipe.setActivity(document, 'a1', [] as never)), ['invalid', { kind: 'activity', activity: 'a1' }], model);
    assert.deepEqual(refused(() => recipe.setSequence(document, recipe.sequences(document)[0]!.id, 'x' as never)), ['invalid', { kind: 'sequence', sequence: recipe.sequences(document)[0]!.id }], model);
    assert.deepEqual(refused(() => recipe.addDevice(document, null as never)), ['invalid', whole], model);
    assert.deepEqual(refused(() => recipe.addActivity(document, 7 as never)), ['invalid', whole], model);
    assert.deepEqual(refused(() => recipe.addSequence(document, 'a1', null as never)), ['invalid', { kind: 'activity', activity: 'a1' }], model);
    assert.deepEqual(refused(() => recipe.setKey(document, null as never, { nothing: true })), ['invalid', whole], model);
    assert.deepEqual(refused(() => recipe.setScreen(document, null as never, [])), ['invalid', whole], model);
    assert.deepEqual(refused(() => recipe.remove(document, null as never)), ['invalid', whole], model);
    assert.deepEqual(refused(() => recipe.uses(document, 'd1' as never)), ['invalid', whole], model);
    assert.deepEqual(refused(() => recipe.move(document, null as never, 0)), ['invalid', whole], model);
    assert.deepEqual(refused(() => recipe.keys(document, null as never)), ['invalid', whole], model);
    // An owner naming both a device and an activity, and one naming neither.
    assert.deepEqual(refused(() => recipe.setKey(document, { owner: { device: 'd1', activity: 'a1' } as never, key: 'Info' }, { nothing: true })), ['invalid', whole], model);
    assert.deepEqual(refused(() => recipe.screen(document, {} as never)), ['invalid', whole], model);
    // Kept on between activities is true or false, nothing else.
    assert.deepEqual(refused(() => recipe.setDevice(document, 'd1', { keptOnBetweenActivities: 'yes' as never })), ['invalid', { kind: 'device', device: 'd1' }], model);
    // The control: the same calls with what they take are taken.
    assert.equal(refused(() => recipe.setDevice(document, 'd1', { keptOnBetweenActivities: true })), undefined, model);
    assert.equal(refused(() => recipe.setKey(document, { owner: { activity: 'a1' }, key: 'Info' }, { nothing: true })), undefined, model);
  }
});

test('a refusal the reader gives names the sequence by its name and says what an empty list means, never a position or the file\'s phrase', () => {
  for (const [model, make] of SEQUENCED) {
    const document = make();
    const [sequence] = recipe.sequences(document);
    let said = '';
    try {
      recipe.setSequence(document, sequence!.id, { steps: [] });
    } catch (error) {
      said = error instanceof Error ? error.message : '';
    }
    assert.match(said, new RegExp(`sequence ${sequence!.name}'s steps is empty, and a document states a list only where it holds something$`), model);
    assert.doesNotMatch(said, /sequence [0-9]|said by leaving it out/, model);
  }
});

test('through the main entry with nothing supplied, the check of a Harmony One says once that it judged no name and once no label, and lists everything else', () => {
  // This file imports the main entry alone and supplies the codec nothing, as a renderer that has not yet supplied
  // its fonts, so judging a name, which draws it, cannot be done. The check says so, once, at the document; with the
  // fonts supplied, `toolkit.test.ts` holds what it judges. The labels of a device's own page are judged on a pad as an
  // activity's screen entries are, which draws them too, so the family's label judgement says once that it judged no
  // label, as the Harmony 600, 650 and 700's does below.
  const problems = recipe.check(oneTest());
  const notes = problems.filter((one) => one.code === 'names-not-judged');
  assert.deepEqual(notes.map((one) => [one.severity, one.place]), [['note', { kind: 'document' }], ['note', { kind: 'document' }]]);
  assert.match(notes[0]!.message, /^no name was judged against what a Harmony One draws, since the codec was supplied no \w+/);
  assert.match(notes[1]!.message, /^no screen entry's label was judged against what a Harmony One draws, since the codec was supplied no \w+/);
  assert.deepEqual(problems.filter((one) => one.code === 'name-not-drawable'), []);
  // The control: a model whose family judges no name says nothing of names either way.
  assert.deepEqual(recipe.check(touchTest()).filter((one) => one.code === 'names-not-judged'), []);
});

test('through the main entry with nothing supplied, the check says once that it held no icon to the icon set, and of a document with no icon nothing', () => {

  // The icon set is a file, which nothing here has supplied, so a name cannot be held to it: said once, at the
  // document, as a note, and never by throwing. The control is the same document before an icon was stated.
  const document = oneTest();
  const judged = (checked: typeof document) => recipe.check(checked).filter((one) => one.code === 'icons-not-judged');
  const withIcons = document.activities.slice(0, 2).reduce(
    (now, activity) => recipe.setActivity(now, activity.id!, { icon: 'television-play' }).document,
    document,
  );

  assert.deepEqual(judged(document), []);
  assert.deepEqual(judged(withIcons).map((one) => [one.severity, one.place]), [['note', { kind: 'document' }]]);
  assert.match(judged(withIcons)[0]!.message, /^no icon was held to the icon set, since the codec was supplied no \w+/);
  assert.deepEqual(recipe.check(withIcons).filter((one) => one.code === 'unknown-icon'), []);

});

test('through the main entry with nothing supplied, the check of a Harmony 600, 650 and 700 with screen entries says once that it judged no label, and throws nothing', () => {
  // A screen entry's label is judged by drawing it, and the drawing asks for the icon list, which nothing here has
  // supplied: the check says so once, as it does of the names, rather than throwing and taking the whole list with it.
  for (const name of ['h600-five', 'h650-test', 'h700-test-bright']) {
    const document = recipe.open(JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')));
    assert.ok(document.activities.some((one) => (one.screen ?? []).some((item) => 'device' in item)), `${name} has screen entries`);
    const problems = recipe.check(document);
    const notes = problems.filter((one) => one.code === 'names-not-judged');
    assert.deepEqual(notes.map((one) => [one.severity, one.place]), [['note', { kind: 'document' }], ['note', { kind: 'document' }]], name);
    assert.match(notes[0]!.message, /^no name was judged against what a Harmony (600|650|700)\b.* draws, since /, name);
    assert.match(notes[1]!.message, /^no screen entry's label was judged against what a Harmony (600|650|700)\b.* draws, since the codec was supplied no \w+/, name);
    assert.deepEqual(problems.filter((one) => one.severity === 'error'), [], name);
  }
});
