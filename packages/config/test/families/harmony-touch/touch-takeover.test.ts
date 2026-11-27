/**
 * **A Harmony Touch's documents taken over**: the six documents a Touch was given, read as a takeover through the same
 * `beginTakeover` and `finishTakeover` a compiled configuration goes through, become a document of version 2 that the
 * check passes and the Touch's build takes, and the documents built from it do on the remote what the documents taken
 * over did, scored by behaviour as decision 51 asks, `touch-behaviour.ts`.
 *
 * **The documents here are ours**: the test setup's reference, `references/touch-test.json`, built with a made up
 * account, John Doe's, so nothing here needs the lab or the archive. Logitech's documents and the bench unit's own are
 * scored in `touch-takeover-sets.test.ts`, guarded by the lab.
 *
 * **What is held.**
 *
 * 1. **The begin** lists the seven devices and five activities the documents hold, each device named by the maker and
 *    model the documents state, which is what an application offers a person first when asking for the device,
 *    decision 50, and every device open to be chosen.
 * 2. **With no device chosen**, every device kept on the codes the documents hold: what is left is the favourites and the
 *    pictures alone, the document passes the check, and its build does what the documents did on every one of 788 steps
 *    and 34 gestures. **The control**: the same document with the key one device's map states taken out scores that
 *    key's tap and hold as differences, so the score sees a change of one key.
 * 3. **With every device chosen**, each as the reference carries its definition, the same score, and the LG TV's channel
 *    tuning, which the documents state over the catalogue's, stated on the document's device.
 * 4. **A device's state stated in the document**, decision 55: the LG TV's `Screen` moved only where its value changes,
 *    where the reference's definition moves it on every write. The build writes the state into the LG's record as the
 *    document states it, each value's entry of set type 2; taken over with the reference's definition chosen, the
 *    document states that state whole and nothing is left for it; built and taken over again, the same. **The
 *    control**: the documents of the reference as it is, taken over the same way, state no device's states.
 * 5. **What is refused or left out**: a model a compiled family serves, given documents; a model no family serves; a
 *    finish for another model; an activity of a type the documents' reader does not know, left out with the rest kept;
 *    and a device whose map the reader refuses, left out with each activity that uses it.
 *
 * **Which architectures**: the Harmony Touch alone, whose firmware reports 17 and Logitech's templates file under 18.
 * Nothing here opens a remote.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { beginTakeover, finishTakeover, type TakenOver, type TakeoverChoices } from '../../../src/index.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import type { CarriedDevice } from '../../../src/catalogue/search.ts';
import type { SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { buildTouchDocuments, readTouchDocument, type TouchAccount } from '../../../src/families/harmony-touch/fromnothing.ts';
import type { Recipe } from '../../../src/recipe/recipe.ts';
import { check, setDevice } from '../../../src/recipe/toolkit.ts';
import type { DeviceState } from '../../../src/catalogue/driving.ts';
import { scoreBehaviour } from './touch-behaviour.ts';
import '../../../src/support/resources.node.ts';

// The documents are JSON, and the broken ones are made as such.
type Json = any;

/**
 * A made up account, John Doe's, as `fromrecipe.test.ts` has it: the seven fields of Context a Touch reads, and a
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

/** The test setup's reference, as an application reads it. */
function reference(): Recipe {
  return readTouchDocument(JSON.parse(readFileSync(new URL('../../references/touch-test.json', import.meta.url), 'utf8')));
}

/** The six documents a build of `document` gives with John Doe's account, the account its devices carry. */
function built(document: Recipe): SyncDocuments {
  return buildTouchDocuments(document, { archive: carriedCatalogue(document)!, account: JOHN_DOE });
}

/** A copy of `documents` to break, as JSON. */
function copied(documents: SyncDocuments): Json {
  return JSON.parse(JSON.stringify(documents));
}

/** The kinds of what was left, with the field where one is named, in order. */
function leftOf(done: TakenOver): string[] {
  return done.left.map((one) => ('field' in one ? `${one.left} ${one.field}` : one.left));
}

/** The reference's own definitions, chosen for every device of `documents`' takeover by its name. */
function everyChosen(documents: SyncDocuments): TakeoverChoices {

  const document = reference();
  const takeover = beginTakeover({
    kind: 'documents',
    model: TOUCH.name,
    documents,
  });

  const devices = takeover.devices.map((device) => {

    const own = document.devices.find((one) => one.name === device.name)!;
    const chosen: CarriedDevice = {
      source: 'archive',
      entry: own.device,
      definition: own.definition!,
      protocols: document.protocols ?? [],
    };

    return { device: device.index, chosen };

  });

  return { model: TOUCH, devices };

}

test('a Harmony Touch\'s documents taken over: seven devices named as the documents name them, each open to be chosen, and five activities', () => {

  const takeover = beginTakeover({
    kind: 'documents',
    model: TOUCH.name,
    documents: built(reference()),
  });

  assert.deepEqual(takeover.devices.map((one) => [one.name, one.named?.manufacturer, one.named?.model, one.codes]), [
    ['LG TV', 'LG', 'OLED65G36LA', 63],
    ['Denon AV Receiver', 'Denon', 'AVC-X4800H', 118],
    ['Blu-ray', 'Sony', 'BDP-S6500', 31],
    ['Plex', 'Plex', 'Plex Player', 59],
    ['KPN', 'KPN', 'TV6000COK', 38],
    ['Xbox', 'Microsoft', 'XBox 360 Elite', 54],
    ['Switch', 'Ligawo', '3090063', 10],
  ]);
  assert.deepEqual(takeover.open, takeover.devices.map((one) => ({ need: 'choose-device', device: one.index })));
  assert.deepEqual(takeover.activities.map((one) => [one.name, one.type, one.switchesOn]), [
    ['Watch TV', 'WatchTV', [0, 1]],
    ['Watch a Blu-ray', 'WatchDvd', [0, 1, 2]],
    ['Listen to Music', 'ListenToMusic', [1, 3]],
    ['Switch Box', 'Custom', [0, 4, 6]],
    ['Play a Game', 'PlayGame', [0, 1, 5]],
  ]);

});

test('kept on their own codes, the test setup\'s documents take over with only the favourites and pictures left, check clean, and build to the same behaviour on 788 steps and 34 gestures', () => {

  const documents = built(reference());
  const done = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents }), { model: TOUCH, devices: [] });

  assert.deepEqual(leftOf(done), ['favourites-left-out', 'pictures-left-out']);
  assert.deepEqual(check(done.document, { archive: carriedCatalogue(done.document)! }), []);
  assert.deepEqual(done.devices.map((one) => [one.kept, one.notKept, one.fromChosen]), [
    [63, 0, 'none-chosen'],
    [118, 0, 'none-chosen'],
    [31, 0, 'none-chosen'],
    [59, 0, 'none-chosen'],
    [38, 0, 'none-chosen'],
    [54, 0, 'none-chosen'],
    [10, 0, 'none-chosen'],
  ]);

  const score = scoreBehaviour(documents, built(done.document));

  assert.equal(score.same, 788);
  assert.deepEqual(score.differ, []);
  assert.equal(score.gesturesSame, 34);
  assert.deepEqual(score.gesturesDiffer, []);

  // The control: the key the Denon's own map states on Red taken out of the document is a difference on its tap and
  // its hold.
  const denon = done.document.devices[1]!;
  const fewer: Recipe = {
    ...done.document,
    devices: [
      done.document.devices[0]!,
      { ...denon, keys: (denon.keys ?? []).filter((one) => one.key !== 'Red') },
      ...done.document.devices.slice(2),
    ],
  };
  const changed = scoreBehaviour(documents, built(fewer));

  assert.ok((denon.keys ?? []).some((one) => one.key === 'Red'));
  assert.deepEqual(changed.differ.map((one) => one.step), [
    'device Denon AV Receiver key Red tap',
    'device Denon AV Receiver key Red hold',
  ]);

});

test('with every device chosen, the test setup\'s documents build to the same behaviour, the LG TV\'s channel tuning stated over the catalogue\'s', () => {

  const documents = built(reference());
  const takeover = beginTakeover({ kind: 'documents', model: TOUCH.name, documents });
  const done = finishTakeover(takeover, everyChosen(documents));

  assert.deepEqual(leftOf(done), ['favourites-left-out', 'pictures-left-out']);
  assert.deepEqual(check(done.document, { archive: carriedCatalogue(done.document)! }), []);
  assert.deepEqual(done.document.devices[0]!.channelTuning, {
    fixedDigits: 3,
    start: [],
    finish: [],
    greaterTen: [],
    greaterHundred: [],
  });

  const score = scoreBehaviour(documents, built(done.document));

  assert.equal(score.same, 788);
  assert.deepEqual(score.differ, []);
  assert.equal(score.gesturesSame, 34);

});

/**
 * The test setup's reference with the LG TV's `Screen` moved only where its value changes, each value's steps as the
 * definition states them, as Logitech's compiles of a Harmony One move a picture source.
 */
function screenOnAChange(): { readonly document: Recipe; readonly screen: DeviceState } {

  const document = reference();
  const lg = document.devices[0]!;
  const record = lg.definition!.record as { states: { Screen: { values: { name: string; select: { commands: unknown[] }[] }[] } } };
  const screen: DeviceState = {
    values: record.states.Screen.values.map((value) => ({
      name: value.name,
      select: [{
        setType: 2,
        steps: value.select[0]!.commands.map((step) => (typeof step === 'string'
          ? { kind: 'send' as const, command: step }
          : { kind: 'wait' as const, ms: (step as { delayMs: number }).delayMs })),
      }],
    })),
  };

  return { document: setDevice(document, lg.id!, { states: { Screen: screen } }).document, screen };

}

/** The set types of each value of a device record's state `name`, as the documents hold them. */
function setTypesOf(documents: SyncDocuments, device: number, name: string): number[] {

  const record = documents.DeviceList!.DevicesWithFeatures[device]!;
  const feature = (record.DeviceFeatures ?? []).find((one) => (one as Json).__type === 'InternalStateFeature' && (one as Json).StateName === name) as Json;

  return feature.StateValues.map((value: Json) => value.ActionSetType);

}

test('a device\'s state stated in the document is written into its record, and a takeover states it whole where the device chosen keeps it otherwise; built and taken over again, the same', () => {

  // The control: the reference as it is, every device chosen, states no device's states.
  const plain = built(reference());
  const control = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents: plain }), everyChosen(plain));
  assert.deepEqual(control.document.devices.map((one) => one.states), control.document.devices.map(() => undefined));
  assert.deepEqual(setTypesOf(plain, 0, 'Screen'), Array.from({ length: 10 }, () => 1));

  // The build writes the stated Screen: every value's entry of set type 2, sent only on a change.
  const { document, screen } = screenOnAChange();
  assert.deepEqual(check(document, { archive: carriedCatalogue(document)! }), []);
  const documents = built(document);
  assert.deepEqual(setTypesOf(documents, 0, 'Screen'), Array.from({ length: 10 }, () => 2));

  // Taken over with the reference's definition chosen, which moves it on every write: the state stated whole, nothing
  // left for it, and the rest as before.
  const done = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents }), everyChosen(documents));
  assert.deepEqual(leftOf(done), ['favourites-left-out', 'pictures-left-out']);
  assert.deepEqual(done.document.devices.map((one) => one.states), [{ Screen: screen }, ...done.document.devices.slice(1).map(() => undefined)]);
  assert.deepEqual(check(done.document, { archive: carriedCatalogue(done.document)! }), []);

  // Built and taken over again, the same.
  const again = built(done.document);
  assert.deepEqual(setTypesOf(again, 0, 'Screen'), Array.from({ length: 10 }, () => 2));
  const redone = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents: again }), everyChosen(again));
  assert.deepEqual(redone.document.devices[0]!.states, { Screen: screen });

});

test('a takeover of documents is refused for a model a compiled family serves and for a model no family serves, and a finish for another model', () => {

  const documents = built(reference());

  assert.throws(() => beginTakeover({ kind: 'documents', model: 'Harmony 650', documents }), /Harmony 650/);
  assert.throws(() => beginTakeover({ kind: 'documents', model: 'Harmony Nothing', documents }), /Harmony Nothing/);

  const takeover = beginTakeover({ kind: 'documents', model: TOUCH.name, documents });

  assert.throws(() => finishTakeover(takeover, { model: { name: 'Harmony 650', skin: 72 }, devices: [] }), /Harmony 650/);

});

test('an activity the documents\' reader refuses is left out and the rest taken over; a device it refuses is left out with every activity using it', () => {

  // An activity of a type that is no type of Logitech's.
  const strange = copied(built(reference()));
  strange.ActivityList.Activities[3].Type = 999;
  const one = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents: strange }), { model: TOUCH, devices: [] });

  assert.deepEqual(one.document.activities.map((a) => a.name), ['Watch TV', 'Watch a Blu-ray', 'Listen to Music', 'Play a Game']);
  assert.ok(one.left.some((l) => l.left === 'activity-left-out' && l.activity === 3));

  // A button of the Xbox's own map marked deleted on the remote, which the reader does not describe.
  const deleted = copied(built(reference()));
  const xbox = deleted.DeviceList.DevicesWithFeatures[5].Device['Id-'];
  const map = deleted.MapList.ButtonMaps.find((m: Json) => m['DeviceId-'] === xbox);
  map.Buttons[0].ButtonState = 4;
  const two = finishTakeover(beginTakeover({ kind: 'documents', model: TOUCH.name, documents: deleted }), { model: TOUCH, devices: [] });

  assert.deepEqual(two.document.devices.map((d) => d.name), ['LG TV', 'Denon AV Receiver', 'Blu-ray', 'Plex', 'KPN', 'Switch']);
  assert.deepEqual(two.document.activities.map((a) => a.name), ['Watch TV', 'Watch a Blu-ray', 'Listen to Music', 'Switch Box']);
  assert.ok(two.left.some((l) => l.left === 'device-left-out' && l.device === 5));
  assert.ok(two.left.some((l) => l.left === 'activity-left-out' && l.activity === 4));

});
