/**
 * **A step of an activity's start or end that runs one of the activity's sequences, on a Harmony Touch.** A Touch's
 * activity holds a command, a channel or a delay as a step and nothing that runs a sequence, while a sequence is itself a
 * list of commands and delays the engine sends in order, `reference/architectures/harmony-touch/activities-and-buttons.md`
 * "Sequences" and "An activity: what it is made of". So the build lays such a step out as the sequence's own commands
 * and pauses in its place, `laidOut` in `families/harmony-touch/recipemaps.ts`.
 *
 * What is held, on the test setup's Watch a Blu-ray and its Test Sequence, the Blu-ray's Stop, a pause of a second and
 * its TopMenu:
 *
 * 1. **The documents are those of the same steps stated directly**: a start of the LG TV's Mute, the sequence and a pause
 *    of two seconds, and an end of the sequence, build the same six documents as the start and end that state the
 *    sequence's three steps in its place.
 * 2. **The engine sends them**: started, the activity sends Mute, Stop and TopMenu after its devices' power and inputs,
 *    TopMenu 1135 ms after Stop as the engine's model has it; switched off, the end's Stop and TopMenu go before the
 *    power offs.
 * 3. **Read back**, the documents taken over give the start and end as those commands and pauses: nothing in the
 *    documents says they came from a sequence, so the takeover cannot give the step back as one.
 * 4. **A sequence the activity does not hold** is refused, in the toolkit's words where the toolkit is asked and in the
 *    build's where a document is built.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { beginTakeover, finishTakeover } from '../../../src/index.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import type { SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { TIMING, TouchEngine } from '../../../src/families/harmony-touch/engine.ts';
import { buildTouchDocuments, readTouchDocument, type TouchAccount } from '../../../src/families/harmony-touch/fromnothing.ts';
import { readConfiguration } from '../../../src/families/harmony-touch/read.ts';
import type { Recipe, RecipeActivityStep } from '../../../src/recipe/recipe.ts';
import { check, setActivity } from '../../../src/recipe/toolkit.ts';
import '../../../src/support/resources.node.ts';

/**
 * A made up account, John Doe's, as the takeover's tests have it: the seven fields of Context a Touch reads, and a
 * favourites address on a domain that resolves nowhere.
 */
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

const TOUCH = { name: 'Harmony Touch' } as const;

const ACTIVITY = 'Watch a Blu-ray';

/** The test setup's reference, as an application reads it. */
function reference(): Recipe {
  return readTouchDocument(JSON.parse(readFileSync(new URL('../../references/touch-test.json', import.meta.url), 'utf8')));
}

/** The six documents a build of `document` gives with John Doe's account. */
function built(document: Recipe): SyncDocuments {
  return buildTouchDocuments(document, { archive: carriedCatalogue(document)!, account: JOHN_DOE });
}

/** The reference with Watch a Blu-ray's start and end as given, devices and sequences by their ids. */
function withSteps(start: readonly RecipeActivityStep[], end: readonly RecipeActivityStep[]): Recipe {

  const document = reference();
  const activity = document.activities.find((one) => one.name === ACTIVITY)!;

  return setActivity(document, activity.id!, { start, end }).document;

}

const document = reference();
const idOf = (name: string): string => document.devices.find((one) => one.name === name)!.id!;
const SEQUENCE = document.activities.find((one) => one.name === ACTIVITY)!.sequences![0]!;
const MUTE = { device: idOf('LG TV'), command: 'Mute' };
const STOP = { device: idOf('Blu-ray'), command: 'Stop' };
const TOP_MENU = { device: idOf('Blu-ray'), command: 'TopMenu' };

/** The start and end running the sequence, and the same stated step by step. */
const RUNS = withSteps([MUTE, { sequence: SEQUENCE.id! }, { pause: 20 }], [{ sequence: SEQUENCE.id! }]);
const STATED = withSteps([MUTE, STOP, { pause: 10 }, TOP_MENU, { pause: 20 }], [STOP, { pause: 10 }, TOP_MENU]);

test('a step running one of the activity\'s sequences builds the same documents as the sequence\'s commands and pauses stated in its place', () => {

  assert.deepEqual(SEQUENCE.name, 'Test Sequence');
  assert.deepEqual(SEQUENCE.steps, [{ device: 'Blu-ray', command: 'Stop' }, { pause: 10 }, { device: 'Blu-ray', command: 'TopMenu' }]);
  assert.deepEqual(check(RUNS, { archive: carriedCatalogue(RUNS)! }), []);

  const runs = built(RUNS);

  assert.deepEqual(runs, built(STATED));

  // The steps as the reader reads them: the start's after the three power places, the end's from 1, and the power offs
  // after the end's three.
  const read = readConfiguration(runs).activities.find((one) => one.name === ACTIVITY)!;

  assert.deepEqual(read.enter.length, 5);
  assert.deepEqual(read.leave.length, 3);

});

test('started and switched off, the engine sends the sequence\'s commands with its pause at the step\'s place', () => {

  const engine = new TouchEngine(
    readConfiguration(built(RUNS)),
    TIMING.low,
    (once) => once,
  );
  const sent = engine.start(ACTIVITY);
  const names = sent.map((one) => `${one.device} ${one.command}`);

  // After the devices' power and inputs, the start's own steps: Mute, then the sequence's Stop and TopMenu.
  assert.deepEqual(names.slice(-3), ['LG TV Mute', 'Blu-ray Stop', 'Blu-ray TopMenu']);
  const [stop, topMenu] = sent.slice(-2);
  // TopMenu heard 1135 ms after Stop, the sequence's second and the engine's model of the rest: within the silences
  // the reference measured on a unit between these two codes with a pause of a second, 1132 to 1192 ms.
  assert.equal(Math.round(topMenu!.heardMs - stop!.heardMs), 1135);

  // Off: the end's steps go before the power offs, the sequence's two commands first.
  engine.idle();
  const off = engine.start(undefined).map((one) => `${one.device} ${one.command}`);

  assert.deepEqual(off.slice(0, 2), ['Blu-ray Stop', 'Blu-ray TopMenu']);

});

test('taken over, the documents give the start and end back as the commands and pauses the sequence runs', () => {

  const documents = built(RUNS);
  const done = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents }), { model: TOUCH, devices: [] });
  const back = done.document.activities.find((one) => one.name === ACTIVITY)!;

  assert.deepEqual(back.start, [
    { device: 'LG TV', command: 'Mute' },
    { device: 'Blu-ray', command: 'Stop' },
    { pause: 10 },
    { device: 'Blu-ray', command: 'TopMenu' },
    { pause: 20 },
  ]);
  assert.deepEqual(back.end, [{ device: 'Blu-ray', command: 'Stop' }, { pause: 10 }, { device: 'Blu-ray', command: 'TopMenu' }]);
  assert.deepEqual(back.sequences?.map((one) => one.name), ['Test Sequence']);

});

test('a step running a sequence the activity does not hold is refused by the toolkit, and by the build where a document states one', () => {

  const watchTv = document.activities.find((one) => one.name === 'Watch TV')!;

  assert.throws(() => setActivity(document, watchTv.id!, { start: [{ sequence: SEQUENCE.id! }] }));

  const stated = {
    ...document,
    activities: document.activities.map((one) => (one === watchTv ? { ...one, start: [{ sequence: SEQUENCE.name }] } : one)),
  };

  assert.throws(() => built(stated), /the activity Watch TV's start's step 1 runs the sequence Test Sequence, which the activity does not hold/);

});
