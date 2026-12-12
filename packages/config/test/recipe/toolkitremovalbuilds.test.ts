/**
 * **A removal leaves nothing behind that a build trips on**: every device of a reference document removed one after
 * another through `recipe.remove`, and every activity the same way, and after each removal the toolkit's `check` and
 * `buildFromRecipe` agree, and a configuration built holds exactly the devices the document still holds. Held on every
 * family that builds from a document: the Harmony One, the Harmony 600, 650 and 700, the Harmony 300 and 350, and the
 * Harmony Touch.
 *
 * **Why.** A build that refuses a document the check passed, after removals, has two readings: a reference to a
 * removed device left behind, which would be wrong on every family, since the removal is the toolkit's and not a
 * family's; or a rule of one family's build the check does not list. The Harmony 350's test setup for a Harmony 300,
 * its televisions, the Kodi and the Knoll removed, builds on the Harmony 350, so nothing of them is left behind; what
 * the Harmony 300's build refused there were rules of its own, which are gone or listed now,
 * `toolkitbuildrefusals.test.ts`. This file guards against the first reading on every family, so a reference a
 * removal leaves behind cannot survive on any of them; its control is that path with the rule of the one refusal left
 * on it, the fifth favourite channel, taken out of what the family tells the check.
 *
 * **What agreeing means here**: a document the build takes is one the check lists no error for, and a document the
 * build refuses is one the check lists the refusal's words for, since a removal on the Harmony 300 and 350 can leave a
 * long press device alone on its key or Watch TV with no device changing channels, which only the person can settle.
 * A build that throws anything but a refusal fails the test outright. **What the build holds**: on a compiled family
 * the configuration's named devices, by the label the remote shows, against the document's; on the Harmony Touch the
 * device list's names, and every device id any of the six documents names among the device list's ids.
 *
 * The screen families' builds take seconds each, so their paths run in the slow tier, each on its test setup cut to
 * the two activities that hold every kind of reference a removal has to take away, `referenceCutTo`: TV kijken, whose
 * television and receiver it puts on an input, the receiver for its volume, and whose box changes its channels and
 * fills its screen; and Plasma kijken, whose plasma is its picture and its volume, and whose screen shows the box's
 * commands and runs Radio, a sequence of the box's. So the path removes a device an activity puts on an input, a
 * device two activities use, and the device a screen and a sequence send to, the box first, and ends with one device,
 * the plasma, used by Plasma kijken, and TV kijken using none; and then each of the two activities, the second leaving
 * a document with no activity. The everyday run holds the Harmony 650 after four removals and with one device left,
 * two builds of the whole setup, and the Harmony 300, 350 and Touch paths whole.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import {
  activities,
  buildFromRecipe,
  chooseByModel,
  ComposeError,
  devices,
  parse,
  recipe,
  type Recipe,
} from '../../src/node.ts';
import { onAnotherModel, referenceCutTo } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const ACCOUNT = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as never;
const BUILT_AT = '2026-11-19T09:00:00';

/** A reference recipe opened, with its model replaced where `model` is given. */
function opened(name: string, model?: Recipe['model']): Recipe {

  const json = JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Recipe;

  return recipe.open(model === undefined ? json : { ...json, model });

}

/** A device's name as a configuration labels it: a space is an underscore there. */
const label = (name: string): string => name.replace(/ /g, '_');

/** Every value of a member named `DeviceId-` or `DeviceId` anywhere in `value`. */
function deviceIdsNamed(value: unknown): unknown[] {
  if (Array.isArray(value)) return value.flatMap(deviceIdsNamed);
  if (value === null || typeof value !== 'object') return [];

  return Object.entries(value).flatMap(([key, inner]) => (key === 'DeviceId-' || key === 'DeviceId'
    ? [inner, ...deviceIdsNamed(inner)]
    : deviceIdsNamed(inner)));
}

/**
 * The check and the build of `document` held against each other, `about` naming the step: the build's refusal, where
 * it refuses, is among the check's errors; where it builds, the check lists no error and what it built holds the
 * document's devices and no other. Answers whether it built.
 */
function holds(document: Recipe, about: string): boolean {

  const errors = recipe
    .check(document)
    .filter((problem) => problem.severity === 'error')
    .map((problem) => problem.message);

  let built;
  try {
    built = buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT });
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    assert.ok(errors.some((one) => error.message.endsWith(one)), `${about}: the build refuses "${error.message}" and the check lists ${JSON.stringify(errors)}`);
    return false;
  }

  assert.deepEqual(errors, [], `${about}: built, and the check lists errors`);
  const names = document.devices.map((one) => one.name);
  if (built.kind === 'configuration') {
    const held = devices(parse(built.bytes))
      .flatMap((one) => (one.name === undefined ? [] : [one.name]))
      .sort();
    assert.deepEqual(held, names.map(label).sort(), `${about}: the devices built`);
    return true;
  }

  assert.equal(built.kind, 'documents', about);
  const list = built.documents.DeviceList;
  assert.ok(list !== undefined, `${about}: a device list`);
  const listed = list.DevicesWithFeatures.map((one) => one.Device);
  assert.deepEqual(listed.map((one) => one.Name).sort(), [...names].sort(), `${about}: the device list`);
  const ids = new Set<unknown>(listed.map((one) => one['Id-']));
  const named = Object.values(built.documents).flatMap(deviceIdsNamed);
  assert.ok(named.length > 0 || names.length === 0, `${about}: no document names a device`);
  for (const id of named) assert.ok(ids.has(id), `${about}: a document names device ${String(id)}, which the device list does not hold`);

  return true;

}

/**
 * The devices of `document` named in `order` removed one after another, every device in its own order where none is
 * given, and then, from the document as it was, every activity, each step held, `holds`. Answers how many of the steps
 * built.
 */
function removedInTurn(
  document: Recipe,
  about: string,
  order: readonly string[] = document.devices.map((one) => one.name),
): number {

  let builds = 0;
  let after = document;
  for (const name of order) {
    const device = after.devices.find((one) => one.name === name);
    assert.ok(device !== undefined, `${about} holds ${name}`);
    after = recipe.remove(after, { device: device.id! }).document;
    if (holds(after, `${about} without ${name}`)) builds += 1;
  }

  after = document;
  for (const activity of document.activities) {
    after = recipe.remove(after, { activity: activity.id! }).document;
    if (holds(after, `${about} without the activity ${activity.name}`)) builds += 1;
  }

  return builds;

}

/**
 * The Harmony 350's test setup's devices in an order that leaves a document the build takes at every step: the long
 * presses first, since a long press device left alone on its key is the person's to settle, and the KPN last, since
 * Watch TV changes channels with it while it has another device.
 */
const BUILDABLE_350 = ['Knoll', 'Sony HT', 'Switch', 'Kodi', 'LG TV', 'Plasma', 'Denon', 'KPN'];

test('the Harmony 350\'s test setup with each device and then its activity removed in turn: built at every step', () => {
  const builds = removedInTurn(opened('h350-test'), 'the Harmony 350', BUILDABLE_350);
  assert.equal(builds, BUILDABLE_350.length + 1);
});

test('the Harmony 350\'s test setup with its devices removed in its own order: the check lists every refusal the build makes on the way', () => {
  // A short press device removed before the long press device of its key leaves that one alone, which the build
  // refuses until the long press device goes too: only the last device's removal builds, and the activity's.
  assert.equal(removedInTurn(opened('h350-test'), 'the Harmony 350'), 2);
});

/**
 * The Harmony 350's test setup for a Harmony 300, with the four favourite channels its European keypad has keys for,
 * and its maps worked out again for that printing, from a build of those four.
 */
function forHarmony300(): Recipe {
  const document = opened('h350-test');
  return onAnotherModel({ ...document, favourites: [{ device: 'KPN', channels: ['1', '2', '3', '666'] }] }, { name: 'Harmony 300', skin: 79 });
}

test('the same setup for the Harmony 300 with each device and then its activity removed in turn: built at every step, as on the 350', () => {
  assert.equal(removedInTurn(forHarmony300(), 'the Harmony 300', BUILDABLE_350), BUILDABLE_350.length + 1);
});

test('the same setup for the Harmony 300 with its devices removed in its own order: the check lists every refusal the build makes on the way, as on the 350', () => {
  assert.equal(removedInTurn(forHarmony300(), 'the Harmony 300'), 2);
});

test('the control: with the favourite keys\' rule taken out of what the family tells the check, the Harmony 300 path of four removals with five favourite channels is found disagreeing', () => {
  // The path as a person took it, the televisions and then the Kodi and the Knoll, on the setup's five channels: once
  // the Knoll is gone the fifth channel, which the European keypad has no key for, is all the build refuses. Put back
  // afterwards, whatever happens.
  const path = ['LG TV', 'Plasma', 'Kodi', 'Knoll'];
  const document = opened('h350-test', { name: 'Harmony 300', skin: 79 });
  assert.equal(removedInTurn(document, 'the Harmony 300', path), 0);

  const family = chooseByModel({ name: 'Harmony 300' }).family;
  const kept = family.buildRefusals;
  assert.ok(kept !== undefined);
  const narrowed: typeof kept = (...given) => kept(...given).filter((one) => !/favourite keys/.test(one.message));
  assert.ok(Reflect.set(family, 'buildRefusals', narrowed));
  try {
    assert.throws(() => removedInTurn(document, 'the Harmony 300', path), /without Knoll: the build refuses "KPN's favourite channels: /);
  } finally {
    Reflect.set(family, 'buildRefusals', kept);
  }
});

test('the Harmony Touch\'s test setup with each device but the last and then each activity removed in turn: built at every step but the first, which the check lists, naming no device it no longer holds', () => {
  // The last device stays: a Harmony Touch document with no device builds from the catalogue's protocols, and this
  // file gives the build no archive, as no reference build is given one. A key keeps what it was given, so the
  // television's removal leaves Watch TV's Tap held on the receiver's Mute with nothing on a press, which a button of
  // a Harmony Touch cannot carry: the person's to settle, as a long press device left alone is on the Harmony 350.
  const document = opened('touch-test');
  const order = document.devices.slice(0, -1).map((one) => one.name);
  assert.equal(removedInTurn(document, 'the Harmony Touch', order), order.length + document.activities.length - 1);
});

test('the Harmony 650\'s test setup with four devices removed builds those that are left', () => {
  let document = opened('h650-test');
  for (const device of document.devices.slice(0, 4)) document = recipe.remove(document, { device: device.id! }).document;
  assert.equal(holds(document, 'the Harmony 650 without four devices'), true);
});

test('the Harmony 650\'s test setup with every device but one removed builds, its activities started with one device', () => {
  // With one device the idle record's own case switches it off and no list switches every device off, so an
  // activity's start reads the device to switch off from that case.
  let document = opened('h650-test');
  for (const device of document.devices.slice(0, -1)) document = recipe.remove(document, { device: device.id! }).document;
  assert.equal(document.devices.length, 1);
  assert.ok(document.activities.some((one) => one.devices.length > 0), 'an activity still uses the device');
  assert.equal(holds(document, 'the Harmony 650 with one device'), true);
});

/** The two activities a path of removals is walked on, and the devices removed in turn, every one of theirs but the plasma. */
const CUT_TO = ['TV kijken', 'Plasma kijken'];
const REMOVED = ['KPN', 'LG TV', 'Denon'];

for (const [model, reference] of [
  ['Harmony One', 'one-test'],
  ['Harmony 650', 'h650-test'],
  ['Harmony 700', 'h700-test-bright'],
  ['Harmony 600', 'h600-five'],
] as const) {
  // The plasma stays, so the last step leaves one device and the activity using it, Plasma kijken, its screen and its
  // sequence with nothing of the box's left. The cut is the same on every model, each test setup holding both
  // activities with the same devices.
  test(`the ${model}'s test setup cut to TV kijken and Plasma kijken, with each device but the plasma and then each activity removed in turn: built at every step, as the check says`, slow(), () => {
    const document = referenceCutTo(opened(reference), CUT_TO);
    assert.deepEqual(document.devices.map((one) => one.name).sort(), [...REMOVED, 'Plasma'].sort());
    const builds = removedInTurn(document, `the ${model}`, REMOVED);
    assert.equal(builds, REMOVED.length + CUT_TO.length);
  });
}

test('the Harmony One\'s test setup with the Switch and the activity Plasma kijken removed builds without either, the document synced to the spare', () => {

  // The two removals of the bench run, in its order: the device first, which takes the Switch out of Kodi kijken and
  // marks that activity for the person, then the activity.
  let document = opened('one-test');
  const removed = recipe.remove(document, { device: document.devices.find((one) => one.name === 'Switch')!.id! });
  assert.deepEqual(
    removed.effects.map((one) => one.message),
    [
      'activity Kodi kijken no longer uses Switch',
      'activity Kodi kijken needs attention: Switch was removed, and no key of the activity does otherwise now',
    ],
  );
  document = removed.document;
  document = recipe.remove(document, { activity: document.activities.find((one) => one.name === 'Plasma kijken')!.id! }).document;

  assert.deepEqual(recipe.check(document), []);
  const built = buildFromRecipe(document, { builtAt: BUILT_AT, account: ACCOUNT });
  assert.equal(built.kind, 'configuration');
  const c = parse((built as { bytes: Uint8Array }).bytes);
  assert.deepEqual(
    devices(c).map((one) => one.name).sort(),
    ['Denon', 'KPN', 'Kodi', 'LG_TV', 'Plasma', 'Sony_HT'],
  );
  assert.deepEqual(
    activities(c).sort((a, b) => a.activity - b.activity).map((one) => one.name),
    ['TV kijken', 'Film kijken', 'Muziek', 'Kodi kijken'],
  );
});
