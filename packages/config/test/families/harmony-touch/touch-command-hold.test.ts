/**
 * **A command held for a time on a Harmony Touch**, a document's `RecipeSending.holdMs`: written as the `Duration`
 * of each step of the device's own lists that sends the command, and refused where anything else also sends it,
 * `families/harmony-touch/hold.ts`.
 *
 * **Why.** The Touch's engine reads a press's `Duration` on a step of a device's own lists and nowhere else, so a key,
 * a gesture, a screen entry, a sequence, an activity's own step and a channel's digits send a command unheld whatever
 * the document says, `reference/architectures/harmony-touch/devices-and-infrared.md`, "Delays a device states". A hold
 * is on the command and holds wherever it is sent, so the build writes it only where the device's own lists are the
 * only places the command is sent, and refuses it otherwise.
 *
 * What is held, on the test setup's reference, whose definitions it carries, so no lab is needed:
 *
 * 1. **Written where only the device's own lists send it**: the Blu-ray's PowerOff with the device's own screen stated
 *    empty, so nothing but its power off list sends it. Every byte of the six documents is that of the same document
 *    holding nothing, but the power off step's `Duration`, which is the hold; the engine's model holds that code for
 *    the time when Off switches the Blu-ray off, and holds nothing where the document states no hold, the control.
 * 2. **Over the catalogue's own hold**: the Xbox's power steps each hold for 2000 ms in the catalogue; a document holding
 *    PowerOff for 1500 ms writes 1500 on that step, and PowerOn, which it does not tune, keeps 2000.
 * 3. **Refused where something else sends it**, by the build and by `check` in the same words, each naming the place:
 *    the device's own screen entry (the reference as it is), an activity's key, a sequence a key runs and an activity's
 *    step at its end; each document is test 1's with that one place added, so test 1 is the control that the rule bites
 *    on the place and not on the hold.
 * 4. **The judgement on its own**, on a setup made by hand: a channel tuned by a step and the favourite channels send a
 *    channel's digits, a step holding a key down carries no time, a command the device does not have is refused, and a
 *    command held where nothing else sends it is not.
 *
 * **What it does not settle.** That the remote holds the code as long as the document says: the held code on a unit
 * is the reference's measurement of the catalogue's own `Duration`, and a document's hold has not been heard. **Width**:
 * the Harmony Touch alone, firmware 4.15.330, whose firmware reports architecture 17 and Logitech's templates file it
 * under 18.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import { ComposeRefusal } from '../../../src/families/harmony-touch/compose.ts';
import type { DeviceWithFeatures, SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { TIMING, TouchEngine } from '../../../src/families/harmony-touch/engine.ts';
import { buildTouchDocuments, readTouchDocument, type TouchAccount } from '../../../src/families/harmony-touch/fromnothing.ts';
import { touchHoldRefusalsOf, withTouchHolds } from '../../../src/families/harmony-touch/hold.ts';
import { readConfiguration } from '../../../src/families/harmony-touch/read.ts';
import type { TouchSetup } from '../../../src/families/harmony-touch/setup.ts';
import type { Recipe } from '../../../src/recipe/recipe.ts';
import { check } from '../../../src/recipe/toolkit.ts';
import '../../../src/support/resources.node.ts';

type Json = any;

/** A made up account, John Doe's, as the takeover's tests have it, with a favourites address that resolves nowhere. */
const JOHN_DOE = {
  context: {
    'AccountId-': '1000001',
    CountryCode: 'NL',
    Email: 'john.doe@example.com',
    HouseholdUserProfileUri: null,
    InstallerId: null,
    Language: 'en-GB',
    SetupSession: { Type: 0, SetupType: null },
  },
  tuning: {
    DeviceProfileUri: 'https://example.invalid/john-doe/favourites',
    ContentProfileKey: 1,
  },
} as unknown as TouchAccount;

const HOLD_MS = 1500;

/** The test setup's reference as parsed JSON, to change before it is read. */
const referenceJson = (): Json => JSON.parse(readFileSync(new URL('../../references/touch-test.json', import.meta.url), 'utf8'));

const deviceOf = (document: Json, name: string): Json => document.devices.find((one: Json) => one.name === name);
const activityOf = (document: Json, name: string): Json => document.activities.find((one: Json) => one.name === name);

/** The reference with a device's own screen stated empty, so nothing but its own lists sends its power commands. */
function withoutScreen(device: string, change?: (document: Json) => void): Recipe {

  const document = referenceJson();
  deviceOf(document, device).screen = [];
  change?.(document);

  return readTouchDocument(document);

}

/** A change holding one command of a device for `HOLD_MS`. */
const holding = (device: string, command: string) => (document: Json): void => {
  deviceOf(document, device).commands = { [command]: { sending: { holdMs: HOLD_MS } } };
};

/** The six documents a build of `document` gives with John Doe's account. */
function built(document: Recipe): SyncDocuments {
  return buildTouchDocuments(document, { archive: carriedCatalogue(document)!, account: JOHN_DOE });
}

/** One device's record in a built set, by its name. */
function recordOf(documents: SyncDocuments, name: string): Json {
  return documents.DeviceList!.DevicesWithFeatures.find((one) => one.Device.Name === name);
}

/** Every press step of a record's features naming `command`, with its `Duration`. */
function pressesOf(record: Json, command: string): Json[] {

  const out: Json[] = [];
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) x.forEach(walk);
    else if (typeof x === 'object' && x !== null) {
      const one = x as Json;
      if (String(one.__type).includes('IRPressAction') && one.IRCommandName === command) out.push(one);
      Object.values(one).forEach(walk);
    }
  };
  walk(record.DeviceFeatures);

  return out;

}

/** The messages `check` lists about how a command is sent. */
function sendingProblems(document: Recipe): string[] {
  return check(document, { archive: carriedCatalogue(document)! })
    .map((one) => one.message)
    .filter((message) => message.includes('cannot be sent as stated'));
}

/** What the engine sends for the Blu-ray's PowerOff when Watch a Blu-ray is started and then switched off. */
function offHold(documents: SyncDocuments): (number | undefined)[] {

  const engine = new TouchEngine(
    readConfiguration(documents),
    TIMING.low,
    (once) => once,
  );
  engine.start('Watch a Blu-ray');
  engine.idle();

  return engine
    .start(undefined)
    .filter((one) => one.device === 'Blu-ray' && one.command === 'PowerOff')
    .map((one) => one.holdMs);

}

test('a hold on a command only its device\'s own lists send is written as that step\'s Duration and nowhere else, and the engine holds the code for it', () => {

  const plain = withoutScreen('Blu-ray');
  const held = withoutScreen('Blu-ray', holding('Blu-ray', 'PowerOff'));

  assert.deepEqual(sendingProblems(held), []);

  const before = built(plain);
  const after = built(held);
  const steps = pressesOf(recordOf(after, 'Blu-ray'), 'PowerOff');

  // One step sends it, the power off list's, and it carries the hold where the plain build's carries none.
  assert.deepEqual(steps.map((one) => one.Duration), [HOLD_MS]);
  assert.deepEqual(pressesOf(recordOf(before, 'Blu-ray'), 'PowerOff').map((one) => one.Duration), [null]);

  // Every other byte is the plain build's: the hold put back to none gives the plain documents.
  for (const step of steps) step.Duration = null;

  assert.deepEqual(after, before);

  // The engine's model holds the power off for the time, and holds nothing where no hold is stated, the control.
  assert.deepEqual(offHold(built(held)), [HOLD_MS]);
  assert.deepEqual(offHold(before), [undefined]);

});

test('a hold the catalogue\'s own step states gives way to the document\'s, and a step of a command it does not tune keeps the catalogue\'s', () => {

  const before = built(withoutScreen('Xbox'));
  const after = built(withoutScreen('Xbox', holding('Xbox', 'PowerOff')));
  const holds = (documents: SyncDocuments, command: string) => pressesOf(recordOf(documents, 'Xbox'), command).map((one) => one.Duration);

  assert.deepEqual([holds(before, 'PowerOn'), holds(before, 'PowerOff')], [[2000], [2000]]);
  assert.deepEqual([holds(after, 'PowerOn'), holds(after, 'PowerOff')], [[2000], [HOLD_MS]]);

});

test('a hold on a command a screen entry, an activity\'s key, a sequence or an activity\'s own step also sends is refused by the build and listed by check in the same words', () => {

  const said = (where: string): string => `the device Blu-ray's command PowerOff cannot be sent as stated: ${where} on a Harmony Touch, `
    + `whose engine holds a code for a time only on a press step of a device's own lists, so its hold of ${HOLD_MS} ms would not be sent there`;
  const blu = (command: string) => ({ device: 'Blu-ray', command });

  const cases: readonly (readonly [string, Recipe])[] = [
    // The reference as it is: the Blu-ray's own screen lists its power commands.
    ['the device Blu-ray\'s screen entry PowerOff sends it', readTouchDocument((() => {
      const document = referenceJson();
      holding('Blu-ray', 'PowerOff')(document);
      return document;
    })())],
    // Test 1's document with one other place added, each in turn.
    ['activity Watch a Blu-ray\'s key Red sends it', withoutScreen('Blu-ray', (document) => {
      holding('Blu-ray', 'PowerOff')(document);
      // The press replaced where the activity's whole map states it, since a key is stated once.
      const activity = activityOf(document, 'Watch a Blu-ray');
      activity.keys = [...activity.keys.filter((one: Json) => !(one.key === 'Red' && one.press === undefined)), { key: 'Red', action: blu('PowerOff') }];
    })],
    ['activity Watch a Blu-ray\'s sequence Test Sequence sends it', withoutScreen('Blu-ray', (document) => {
      holding('Blu-ray', 'PowerOff')(document);
      activityOf(document, 'Watch a Blu-ray').sequences[0].steps.push(blu('PowerOff'));
    })],
    ['activity Watch a Blu-ray\'s steps at its end send it', withoutScreen('Blu-ray', (document) => {
      holding('Blu-ray', 'PowerOff')(document);
      activityOf(document, 'Watch a Blu-ray').end = [blu('PowerOff')];
    })],
  ];

  for (const [where, document] of cases) {
    assert.deepEqual(sendingProblems(document), [said(where)], where);
    assert.throws(() => built(document), (error: unknown) => error instanceof ComposeRefusal && error.message === said(where), where);
  }

});

/** A device of a setup made by hand, `Box`, whose map binds nothing, and an activity of it changing its channels. */
function handSetup(activity: Partial<TouchSetup['activities'][number]>): TouchSetup {
  return {
    devices: [{
      id: 900_000_101,
      name: 'Box',
      manufacturer: 'Maker',
      model: 'Model',
      controlPort: 0,
      pressRepeats: null,
      interKeyDelayMs: 100,
      interDeviceDelayMs: 500,
      buttons: [],
    }],
    activities: [{
      id: 900_000_201,
      name: 'Watch',
      type: 'WatchTV',
      startScreen: 'Gesturepad',
      devices: [{ device: 'Box', roles: ['ChannelChangingActivityRole'], powerOn: 1, powerOff: 1 }],
      ...activity,
    }],
  } as TouchSetup;
}

/** Box's record: a power toggle list sending `PowerToggle` as `kind`, and the commands named. */
function handRecord(kind: 'IRPressAction' | 'IRHoldAction', commands: readonly string[]): DeviceWithFeatures {
  return {
    Device: { Name: 'Box' },
    DeviceFeatures: [{
      __type: 'PowerFeature',
      PowerTypeId: 2,
      PowerToggleActions: [{ __type: kind, Order: 0, IRCommandName: 'PowerToggle', ...(kind === 'IRPressAction' ? { Duration: null } : {}) }],
    }],
    Commands: commands.map((Name) => ({ Name })),
  } as unknown as DeviceWithFeatures;
}

/** A document holding one command of Box for `HOLD_MS`. */
const holdingBox = (command: string): Recipe => ({
  devices: [{ name: 'Box', device: 'Maker/Model', commands: { [command]: { sending: { holdMs: HOLD_MS } } } }],
} as unknown as Recipe);

test('the judgement on its own: a channel\'s digits from a step and from the favourites, a step holding a key down and a command the device lacks are refused, and a command only its lists send is not', () => {

  const plain = handSetup({});
  const press = [handRecord('IRPressAction', ['PowerToggle', '7'])];
  const whys = (recipe: Recipe, setup: TouchSetup, records: readonly DeviceWithFeatures[]): string[] =>
    touchHoldRefusalsOf(recipe, setup, records).map((one) => one.message.split(': ')[1]!.split(' on a Harmony Touch')[0]!);

  // A digit no channel is tuned with, and the power toggle only its list sends: nothing refused, the control.
  assert.deepEqual(whys(holdingBox('7'), plain, press), []);
  assert.deepEqual(whys(holdingBox('PowerToggle'), plain, press), []);

  // A channel tuned by a step, and the favourite channels the activity shows, both send the digits.
  assert.deepEqual(whys(holdingBox('7'), handSetup({ enter: [{ device: 'Box', channel: '12' }] }), press), [
    'a channel tuned among activity Watch\'s steps at its start sends it as a digit',
  ]);
  assert.deepEqual(whys(holdingBox('7'), handSetup({ tuningDefault: true }), press), [
    'the favourite channels of activity Watch send it as a digit',
  ]);

  // A step of the device's own lists holding the key down carries no time.
  assert.deepEqual(whys(holdingBox('PowerToggle'), plain, [handRecord('IRHoldAction', ['PowerToggle'])]), [
    'a step of the device\'s own lists holds its key down rather than pressing it',
  ]);

  // A command the device does not have: written nowhere.
  assert.deepEqual(touchHoldRefusalsOf(holdingBox('Mute'), plain, press).map((one) => [one.code, one.message]), [[
    'invalid',
    'the device Box\'s command Mute cannot be sent as stated: Box has no command called Mute, so how it is sent cannot be built',
  ]]);

});

test('the writer takes a hold onto every press step of the command, in any case, and gives back what it was given where nothing is held', () => {

  const press = [handRecord('IRPressAction', ['PowerToggle'])];

  assert.equal(withTouchHolds({ devices: [{ name: 'Box', device: 'Maker/Model' }] } as unknown as Recipe, press), press);

  const held = withTouchHolds(holdingBox('powertoggle'), press);
  const toggle = (held[0]!.DeviceFeatures![0] as Json).PowerToggleActions;

  assert.deepEqual(toggle, [{ __type: 'IRPressAction', Order: 0, IRCommandName: 'PowerToggle', Duration: HOLD_MS }]);

});
