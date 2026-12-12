/**
 * **A key keeps what it was given until the person changes it**: the toolkit writes an owner's whole map into the
 * document when the owner is made, the build reads only the document's maps, and working a map out again is a step a
 * person takes, `recipe.resetKeys`.
 *
 * **What is held, per family**, on the references' test setups, each stating every owner's whole map:
 *
 * * **A device added holds every key**, on the Harmony One, the Harmony 650, the Harmony 350 and the Harmony Touch: one
 *   entry per press the model has for a device's own map, each what the family works out for it, a command or nothing,
 *   so the questions answer every press of it as worked out. **An activity made holds every key**, on the three whose
 *   activities have a map; on the Harmony 350, whose activity binds no key, none is written.
 * * **A device given to an activity moves no key**: the volume role moved to another device leaves the activity's map as
 *   it was, and the control, a reset of its keys, moves the volume keys to that device.
 * * **A reset writes the worked out map**: an activity's keys changed by hand and reset are the reference's whole map
 *   again, each change said as an effect at its key.
 * * **A command taken away leaves its key empty**, in the document and, where the build takes a command taken away, the
 *   Harmony One's and the Harmony 650's, in the build; and **a key the document leaves out builds as sending nothing**,
 *   each read back off the built file: the device's own map in device mode and the
 *   activity's map on the Harmony One and the Harmony 650, the device's own map on the Harmony 350, and both on the
 *   Harmony Touch through the setup its documents describe. The control is the same setup built with the key stated,
 *   which sends the command.
 *
 * Builds are of a setup cut to one activity and its devices, `referenceCutTo`, so each takes seconds rather than tens.
 * Scope: the toolkit and the build from a document; no remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import {
  activities, buildFromRecipe, deviceModeMaps, devices, keyCodes, NotBuiltError, parse, recipe, type Container,
} from '../../src/node.ts';
import { infraredCodesPerList } from '../../src/internal.ts';
import { ONE_RECIPE_KEYS } from '../../src/families/harmony-one/recipekeys.ts';
import { FOUR_SLOT_RECIPE_KEYS } from '../../src/families/harmony-600-650-700/recipekeys.ts';
import { NO_SCREEN_RECIPE_KEYS } from '../../src/families/harmony-300-350/recipekeys.ts';
import { deviceOwnKeys } from '../../src/families/harmony-300-350/devices.ts';
import { placeOfTouchKey, TOUCH_DOCUMENT_IDS } from '../../src/families/harmony-touch/recipemaps.ts';
import { describeTouchSetup } from '../../src/families/harmony-touch/setup.ts';
import type { SyncDocuments } from '../../src/families/harmony-touch/documents.ts';
import type { CarriedDevice } from '../../src/catalogue/search.ts';
import type { Recipe, RecipeKey } from '../../src/recipe/recipe.ts';
import type { Owner } from '../../src/recipe/toolkit.ts';
import { referenceCutTo } from '../references/shared.ts';

type Json = any;

const REFERENCES = new URL('../references/', import.meta.url);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** A reference setup, opened, so every device and activity has its id. */
const reference = (name: string): Recipe => recipe.open(JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')));

const ACCOUNT = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as unknown;

/** A device's definition as a search would fetch it, from a device the document carries. */
const fetched = (document: Recipe, name: string): CarriedDevice => {
  const device = document.devices.find((one) => one.name === name)!;
  return { source: 'test', entry: device.device, definition: copy(device.definition!), protocols: copy(document.protocols ?? []) };
};

/** The id of a document's device or activity by its name. */
const deviceId = (document: Recipe, name: string): string => document.devices.find((one) => one.name === name)!.id!;
const activityId = (document: Recipe, name: string): string => document.activities.find((one) => one.name === name)!.id!;

/** An owner's keys as the document states them, by `key/press`, the action as JSON. */
const statedOf = (keys: readonly RecipeKey[] | undefined): Map<string, string> =>
  new Map((keys ?? []).map((one) => [`${one.key}/${one.press ?? 'short'}`, JSON.stringify(one.action)]));

/** The reference setup of each family whose activities have a map, with its activity and the device it moves. */
const MAPPED = [
  { model: 'Harmony One', name: 'one-test', activity: 'TV kijken', volume: 'Denon', other: 'Sony HT' },
  { model: 'Harmony 650', name: 'h650-test', activity: 'TV kijken', volume: 'Denon', other: 'Sony HT' },
  { model: 'Harmony Touch', name: 'touch-test', activity: 'Watch TV', volume: 'Denon AV Receiver', other: 'LG TV' },
] as const;

// ---------------------------------------------------------------------------------------------------
// Written when an owner is made
// ---------------------------------------------------------------------------------------------------

/** The presses of an owner's answer on the places a document states, `built`. */
const statedPresses = (document: Recipe, owner: Owner): { key: string; isDefault: boolean }[] => {
  const statable = new Set(recipe.keyNames(document).filter((one) => one.built).map((one) => one.key));
  return recipe.keys(document, owner)
    .filter((one) => statable.has(one.key))
    .flatMap((one) => one.presses.map((press) => ({ key: one.key, isDefault: press.isDefault })));
};

test('a device added holds every key its model has for a device\'s own map, each as the family works it out', () => {
  for (const [name, device] of [['one-test', 'Denon'], ['h650-test', 'Denon'], ['h350-test', 'Denon'], ['touch-test', 'Denon AV Receiver']] as const) {
    const source = reference(name);
    // Added back to the setup it was taken out of, since on a Harmony 350 a device's map reads the other devices.
    const without = recipe.remove(source, { device: deviceId(source, device) }).document;
    const added = recipe.addDevice(without, { name: device, device: fetched(source, device) }).document;
    const owner: Owner = { device: added.devices.at(-1)!.id! };
    const keys = added.devices.at(-1)!.keys ?? [];
    const presses = statedPresses(added, owner);
    // One entry per press the questions answer, every one of them what the family works out.
    assert.equal(keys.length, presses.length, name);
    assert.ok(presses.every((one) => one.isDefault), name);
    assert.equal(new Set(keys.map((one) => `${one.key}/${one.press ?? 'short'}`)).size, keys.length, name);
    // Both kinds of entry are there: a command and nothing.
    assert.ok(keys.some((one) => 'device' in one.action) && keys.some((one) => 'nothing' in one.action), name);
    // And they are the reference's own map of the same device worked out again, by the same rule.
    const worked = recipe.resetKeys(source, { device: deviceId(source, device) }).document;
    assert.deepEqual(statedOf(keys), statedOf(worked.devices.find((one) => one.name === device)!.keys), name);
  }
});

test('an activity made holds every key its model has for an activity\'s map, and on a Harmony 350, whose activity binds none, it holds none', () => {
  for (const { name, activity } of MAPPED) {
    const source = reference(name);
    const made = source.activities.find((one) => one.name === activity)!;
    const choices = made.devices.map((one) => ({ device: deviceId(source, one.device), roles: [...one.roles] }));
    const without = { ...source, activities: source.activities.filter((one) => one.name !== activity) };
    const added = recipe.addActivity(without, { name: `${activity} again`, type: made.type, devices: choices }).document;
    const keys = added.activities.at(-1)!.keys ?? [];
    const presses = statedPresses(added, { activity: added.activities.at(-1)!.id! });
    assert.equal(keys.length, presses.length, name);
    assert.ok(presses.every((one) => one.isDefault), name);
    // The reference's own activity worked out again, by the same rule from the same devices, states the same map.
    const worked = recipe.resetKeys(source, { activity: activityId(source, activity) }).document;
    assert.deepEqual(statedOf(keys), statedOf(worked.activities.find((one) => one.name === activity)!.keys), name);
  }
  const h350 = reference('h350-test');
  const watch = h350.activities[0]!;
  const again = recipe.addActivity({ ...h350, activities: [] }, {
    name: watch.name,
    type: watch.type,
    devices: watch.devices.map((one) => ({ device: deviceId(h350, one.device), roles: [...one.roles] })),
  }).document;
  assert.equal(again.activities[0]!.keys, undefined);
});

// ---------------------------------------------------------------------------------------------------
// Moved only by a person
// ---------------------------------------------------------------------------------------------------

test('a device given an activity\'s volume role moves no key, and a reset of the activity\'s keys moves the volume keys to it', () => {
  for (const { name, activity, volume, other } of MAPPED) {
    const document = reference(name);
    const id = activityId(document, activity);
    const now = document.activities.find((one) => one.id === id)!;
    // The volume role taken from the receiver and given to another device, joining the activity where it is not in it.
    const devices = now.devices.map((one) => ({
      device: deviceId(document, one.device),
      roles: one.roles.filter((role) => one.device === other || role !== 'Volume'),
    }));
    const otherAt = devices.findIndex((one) => one.device === deviceId(document, other));
    if (otherAt === -1) devices.push({ device: deviceId(document, other), roles: ['Volume'] });
    else devices[otherAt] = { ...devices[otherAt]!, roles: [...devices[otherAt]!.roles, 'Volume'] };
    const changed = recipe.setActivity(document, id, { devices });
    const after = changed.document.activities.find((one) => one.id === id)!;
    assert.deepEqual(after.keys, now.keys, name);
    assert.equal(changed.effects.some((one) => one.place.kind === 'key'), false, name);
    // The control: worked out again, the volume key goes to the device holding the role now.
    const reset = recipe.resetKeys(changed.document, { activity: id }).document.activities.find((one) => one.id === id)!;
    const volumeUp = (keys: readonly RecipeKey[] | undefined): unknown => keys?.find((one) => one.key === 'VolumeUp' && one.press === undefined)?.action;
    assert.deepEqual(volumeUp(now.keys), { device: volume, command: 'VolumeUp' }, name);
    assert.deepEqual(volumeUp(reset.keys), { device: other, command: 'VolumeUp' }, name);
  }
});

test('a reset writes the worked out map back over keys changed by hand, each change an effect at its key', () => {
  for (const { name, activity } of MAPPED) {
    const owner: Owner = { activity: activityId(reference(name), activity) };
    // The reference reset first, since a reference may state a key otherwise than worked out, the Touch's held Menu.
    const document = recipe.resetKeys(reference(name), owner).document;
    let changed = recipe.setKey(document, { owner, key: 'VolumeUp' }, { nothing: true }).document;
    changed = recipe.setKey(changed, { owner, key: 'ChannelUp' }, { nothing: true }).document;
    const reset = recipe.resetKeys(changed, owner);
    assert.deepEqual(reset.document, document, name);
    // In the order of the model's places, which differs between the models.
    assert.deepEqual(reset.effects.map((one) => JSON.stringify(one.place)).sort(), [
      { kind: 'key', owner, key: 'ChannelUp', press: 'short' },
      { kind: 'key', owner, key: 'VolumeUp', press: 'short' },
    ].map((one) => JSON.stringify(one)), name);
    // The control: reset again, nothing changes and nothing is said.
    assert.deepEqual(recipe.resetKeys(reset.document, owner).effects, [], name);
  }
});

// ---------------------------------------------------------------------------------------------------
// Read back off the build
// ---------------------------------------------------------------------------------------------------

/** What a build's press of `key` sends, read off the file: the count of codes, 0 where it sends nothing. */
interface Sent {
  readonly device: number;
  readonly activity?: number;
}

/** The Harmony One's and the 600 family's: the device's own map in device mode and the activity's map, by scan. */
function sentByScan(bytes: Uint8Array, device: string, activity: string, scan: number): Sent {
  const c: Container = parse(bytes);
  const group = devices(c).find((one) => one.name === device)?.group;
  assert.notEqual(group, undefined, `${device} in the build`);
  const mode = deviceModeMaps(c).find((one) => one.group === group)!;
  const own = mode.keypad.filter((one) => one.event === 2 && one.scan === scan).flatMap((one) => one.codes);
  const set = activities(c).find((one) => one.name === activity)?.set;
  assert.notEqual(set, undefined, `${activity} in the build`);
  const its = keyCodes(c).filter((one) => one.where === 'set' && one.index === set && one.event === 2 && one.scan === scan).flatMap((one) => one.codes);
  return { device: own.length, activity: its.length };
}

/** The Harmony 350's: the device's own map, by the scan of the printing of `skin`. */
function sentByNoScreen(bytes: Uint8Array, device: string, scan: number): Sent {
  const c: Container = parse(bytes);
  const group = devices(c).find((one) => one.name === device)?.group;
  assert.notEqual(group, undefined, `${device} in the build`);
  const entry = (deviceOwnKeys(c, group!) ?? []).find((one) => one.scan === scan);
  return { device: entry === undefined ? 0 : (infraredCodesPerList(c).get(entry.list) ?? []).length };
}

/** The Harmony Touch's: the setup its documents describe, the device's map and the activity's, by the key's word. */
function sentOnTouch(documents: SyncDocuments, device: string, activity: string, key: string): Sent {
  const setup = describeTouchSetup(documents, TOUCH_DOCUMENT_IDS);
  // A device's own command is named alone, another device's with the device; a key no button binds sends nothing.
  const pressOf = (buttons: readonly Json[]): number => {
    const button = buttons.find((one) => one.key !== undefined && placeOfTouchKey(one.key) === key);
    if (button === undefined) return 0;
    return typeof button.press === 'string' || 'command' in button.press ? 1 : 0;
  };
  return {
    device: pressOf(setup.devices.find((one) => one.name === device)!.buttons),
    activity: pressOf(setup.activities.find((one) => one.name === activity)!.buttons ?? []),
  };
}

/** A document with the press of `key` taken out of the owners named, so it states nothing there. */
function withoutKey(document: Recipe, key: string, device: string, activity: string | undefined): Recipe {
  const out = (keys: readonly RecipeKey[] | undefined): RecipeKey[] => (keys ?? []).filter((one) => !(one.key === key && one.press === undefined));
  return {
    ...document,
    devices: document.devices.map((one) => (one.name === device ? { ...one, keys: out(one.keys) } : one)),
    activities: document.activities.map((one) => (one.name === activity ? { ...one, keys: out(one.keys) } : one)),
  };
}

/** Each family's case: the setup cut to one activity, built, and read back at the volume key. */
const CASES = [
  {
    name: 'one-test', activity: 'TV kijken', device: 'Denon',
    sent: (document: Recipe): Sent => sentByScan(built(document), 'Denon', 'TV kijken', ONE_RECIPE_KEYS.scanOf('VolumeUp')!),
  },
  {
    name: 'h650-test', activity: 'TV kijken', device: 'Denon',
    sent: (document: Recipe): Sent => sentByScan(built(document), 'Denon', 'TV kijken', FOUR_SLOT_RECIPE_KEYS.scanOf('VolumeUp')!),
  },
  {
    name: 'h350-test', activity: undefined, device: 'Denon',
    sent: (document: Recipe): Sent => sentByNoScreen(built(document), 'Denon', NO_SCREEN_RECIPE_KEYS.scanOf('VolumeUp', document.model.skin)!),
  },
  {
    name: 'touch-test', activity: 'Watch TV', device: 'Denon AV Receiver',
    sent: (document: Recipe): Sent => sentOnTouch(builtDocuments(document), 'Denon AV Receiver', 'Watch TV', 'VolumeUp'),
  },
] as const;

/** A compiled family's build of `document`, its bytes. */
function built(document: Recipe): Uint8Array {
  const made = buildFromRecipe(document, { builtAt: '2026-01-01T12:00:00', record: false });
  assert.equal(made.kind, 'configuration');
  return (made as { bytes: Uint8Array }).bytes;
}

/** The Harmony Touch's build of `document`, its documents. */
function builtDocuments(document: Recipe): SyncDocuments {
  const made = buildFromRecipe(document, { builtAt: '2026-01-01T12:00:00', account: ACCOUNT as never });
  assert.equal(made.kind, 'documents');
  return (made as { documents: SyncDocuments }).documents;
}

/** The reference cut to the case's activity, or to its first activity on a model whose activity binds no key. */
const cut = (name: string, activity: string | undefined): Recipe => {
  const document = reference(name);
  return referenceCutTo(document, [activity ?? document.activities[0]!.name]);
};

test('a key the document leaves out builds as sending nothing, read back off the built file, and stated it sends the command', slow(), () => {
  for (const { name, activity, device, sent } of CASES) {
    const document = cut(name, activity);
    // The control: stated, the receiver's volume key sends its code in its own map and in the activity's.
    const stated = sent(document);
    assert.ok(stated.device > 0, `${name}: the device's own key sends`);
    if (stated.activity !== undefined) assert.ok(stated.activity > 0, `${name}: the activity's key sends`);
    // Left out of both maps, it sends nothing in either, whatever the family's rules would put there.
    const left = sent(withoutKey(document, 'VolumeUp', device, activity));
    assert.equal(left.device, 0, `${name}: the device's own key left out`);
    if (left.activity !== undefined) assert.equal(left.activity, 0, `${name}: the activity's key left out`);
  }
});

/**
 * The builds that take a command taken away, the Harmony One's and the 600 family's, `buildsRemovedCommands`; the
 * Harmony 350's and the Harmony Touch's refuse a document taking one away as not built, so there the key is held in the
 * document alone.
 */
const BUILDS_REMOVED: ReadonlySet<string> = new Set(['one-test', 'h650-test']);

test('a command taken away leaves its key empty, in the document and in the build, and moves no other key there', slow(), () => {
  for (const { name, activity, device, sent } of CASES) {
    const document = cut(name, activity);
    const taken = recipe.setDeviceCommand(document, deviceId(document, device), 'VolumeUp', 'removed').document;
    const volumeUp = (keys: readonly RecipeKey[] | undefined): unknown => keys?.find((one) => one.key === 'VolumeUp' && one.press === undefined)?.action;
    // In the document: the key stays in each map, doing nothing; every other key is as it was.
    const before = document.devices.find((one) => one.name === device)!;
    const after = taken.devices.find((one) => one.name === device)!;
    assert.deepEqual(volumeUp(after.keys), { nothing: true }, name);
    assert.equal(after.keys!.length, before.keys!.length, name);
    assert.deepEqual(after.keys!.filter((one) => one.key !== 'VolumeUp'), before.keys!.filter((one) => one.key !== 'VolumeUp'), name);
    if (activity !== undefined) {
      assert.deepEqual(volumeUp(taken.activities.find((one) => one.name === activity)!.keys), { nothing: true }, name);
    }
    if (!BUILDS_REMOVED.has(name)) {
      assert.throws(() => sent(taken), (error: unknown) => error instanceof NotBuiltError && /taken away/.test(error.contract), name);
      continue;
    }
    // In the build: nothing sent from either.
    const read = sent(taken);
    assert.equal(read.device, 0, `${name}: the device's own key`);
    if (read.activity !== undefined) assert.equal(read.activity, 0, `${name}: the activity's key`);
  }
});
