/**
 * **A subscreen is one shape on every model, and the toolkit keeps it reachable**: a device's or an activity's screen
 * entry `{ subscreen }` opens one of the owner's `subscreens` by its name, whose first entry the build makes the way
 * back, as Logitech's favourites page on the Harmony 650 is compiled, `reference/config-format/modes-and-keys.md`,
 * "Entering a mode".
 *
 * **What is claimed, on the Harmony 650's test setup with nothing attached and no archive**:
 *
 * * **The reader takes a subscreen on a device and on an activity**, an entry opening one on the screen and on another
 *   subscreen, and refuses in its own words a subscreen no entry could name: an entry naming one the owner lacks, two of
 *   one name, a name with nothing in it, and a subscreen in a document of version 1. Each refusal has the accepted
 *   document beside it as its control.
 * * **The check refuses a subscreen with no way back**, in plain words at the subscreen: one no entry opens, one opened by
 *   two entries, and one opened only from within itself; the control is the same subscreens each opened once from the
 *   screen, which lists none of them.
 * * **The toolkit adds, renames, says the entries of, moves the entries of and removes a subscreen**, the entry opening
 *   it following each change: added last on the screen it is opened from, renamed where it is opened, taken away with
 *   it, together with a subscreen opened from it alone. A move that would leave a subscreen with no way back is refused,
 *   and the same move the other way is taken. **It gives a subscreen a colour of its own**, `#rrggbb`, kept through a
 *   rename and taken away by `null`, and refuses one that is no colour.
 * * **A document stating a subscreen is not built where the model's family makes none**, as a field of version 2 the
 *   build does not read: on the Harmony Touch, and a subscreen's own colour on the Harmony One; a model with no
 *   screen, the Harmony 300, has no subscreen to add.
 *
 * **What is not claimed**: what the build makes of a subscreen on the Harmony 600, 650 and 700, which their family's
 * build tests hold.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { readRecipe, recipe, RecipeError } from '../../src/index.ts';
import { unbuiltFields, type Recipe } from '../../src/recipe/recipe.ts';
import type { Change } from '../../src/recipe/toolkit.ts';

type Json = any;
const REFERENCES = new URL('../references/', import.meta.url);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** The Harmony 650's test setup as a file, version 2, the Denon its third device. */
const h650File = (): Json => JSON.parse(readFileSync(new URL('h650-test.json', REFERENCES), 'utf8'));

/** The Denon with a first screen of three entries and two subscreens it opens, Inputs and Sound. */
function denonOrganised(): Json {
  const json = h650File();
  json.devices[2].screen = [
    { device: 'Denon', command: 'Mute' },
    { subscreen: 'Inputs' },
    { subscreen: 'Sound' },
  ];
  json.devices[2].subscreens = [
    { name: 'Inputs', screen: [{ device: 'Denon', command: 'InputCbl/Sat' }, { device: 'Denon', command: 'InputGame1' }, { device: 'Denon', command: 'InputTuner' }] },
    { name: 'Sound', screen: [{ device: 'Denon', command: 'ModeMovie' }, { device: 'Denon', command: 'ModeMusic' }, { device: 'Denon', command: 'ModeStereo' }] },
  ];
  return json;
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

/** Hold a change to what every change keeps: the document given is untouched, and the new one reads as a recipe. */
function kept(before: Recipe, change: () => Change): Change {
  const given = JSON.stringify(before);
  const result = change();
  assert.equal(JSON.stringify(before), given, 'the document given was changed');
  assert.deepEqual(readRecipe(copy(result.document)), result.document);
  return result;
}

/** The problems the check lists at a subscreen, as the subscreen's name and the sentence. */
const atSubscreens = (document: Recipe): [string, string][] => recipe.check(document)
  .flatMap((one) => (one.place.kind === 'subscreen' ? [[one.place.subscreen, one.message] as [string, string]] : []));

test('the reader takes a subscreen on a device and on an activity, and refuses one no entry could name, each beside its control', () => {

  const read = readRecipe(denonOrganised());
  assert.deepEqual(read.devices[2]!.screen, [{ device: 'Denon', command: 'Mute' }, { subscreen: 'Inputs' }, { subscreen: 'Sound' }]);
  assert.deepEqual(read.devices[2]!.subscreens!.map((one) => [one.name, one.screen.length]), [['Inputs', 3], ['Sound', 3]]);

  // An activity's subscreen, holding a command of another of its devices and one of its sequences, opened from the screen.
  const activity = h650File();
  const plasma = activity.activities[4];
  const sequence = plasma.sequences[0].name;
  plasma.screen = [...plasma.screen, { subscreen: 'More' }];
  plasma.subscreens = [{ name: 'More', screen: [{ device: 'Denon', command: 'Mute' }, { sequence }] }];
  assert.deepEqual(readRecipe(copy(activity)).activities[4]!.subscreens, [{ name: 'More', screen: [{ device: 'Denon', command: 'Mute' }, { sequence }] }]);

  const refusedWith = (json: Json): string => {
    try {
      readRecipe(json);
    } catch (error) {
      if (error instanceof RecipeError) return error.message;
      throw error;
    }
    return 'read';
  };

  // An entry naming a subscreen the device lacks, two subscreens of one name, and one with no name.
  const unknown = denonOrganised();
  unknown.devices[2].screen[1] = { subscreen: 'Setup' };
  assert.match(refusedWith(unknown), /device 3's screen opens the subscreen Setup, which is not one of its subscreens/);
  const twice = denonOrganised();
  twice.devices[2].subscreens[1].name = 'Inputs';
  twice.devices[2].screen[2] = { subscreen: 'Inputs' };
  assert.match(refusedWith(twice), /device 3 has two subscreens named Inputs/);
  const nameless = denonOrganised();
  nameless.devices[2].subscreens[1].name = ' ';
  nameless.devices[2].screen[2] = { subscreen: ' ' };
  assert.match(refusedWith(nameless), /device 3 has a subscreen with no name/);

  // A subscreen is of version 2: the same device in a document of version 1 is refused for it.
  const earlier = denonOrganised();
  earlier.version = 1;
  delete earlier.settings;
  delete earlier.choices;
  for (const device of earlier.devices) delete device.screen;
  assert.match(refusedWith(earlier), /device 3's subscreens is of version 2/);

  // The control for each: the document as organised reads.
  assert.equal(refusedWith(denonOrganised()), 'read');

});

test('the check refuses a subscreen nothing opens, one opened twice and one opened only from within itself, and lists none opened once', () => {

  const document = recipe.open(denonOrganised());
  assert.deepEqual(atSubscreens(document), []);

  const unopened = denonOrganised();
  unopened.devices[2].screen = [{ device: 'Denon', command: 'Mute' }, { subscreen: 'Inputs' }];
  assert.deepEqual(atSubscreens(recipe.open(unopened)), [['Sound', 'device Denon\'s screen: the subscreen Sound is opened by no entry, so nothing on the remote reaches it']]);

  const twice = denonOrganised();
  twice.devices[2].subscreens[0].screen.push({ subscreen: 'Sound' });
  assert.deepEqual(atSubscreens(recipe.open(twice)), [['Sound', 'device Denon\'s screen: the subscreen Sound is opened by 2 entries, and a subscreen goes back to the one screen that opens it']]);

  const within = denonOrganised();
  within.devices[2].screen = [{ device: 'Denon', command: 'Mute' }, { subscreen: 'Inputs' }];
  within.devices[2].subscreens[1].screen.push({ subscreen: 'Sound' });
  assert.deepEqual(atSubscreens(recipe.open(within)), [['Sound', 'device Denon\'s screen: the subscreen Sound is opened only from within itself, so it has no way back to the screen']]);

  // A subscreen opened from another subscreen, once, has its way back: the control for nesting.
  const nested = denonOrganised();
  nested.devices[2].screen = [{ device: 'Denon', command: 'Mute' }, { subscreen: 'Inputs' }];
  nested.devices[2].subscreens[0].screen.push({ subscreen: 'Sound' });
  assert.deepEqual(atSubscreens(recipe.open(nested)), []);

});

test('the toolkit adds a subscreen opened last on its screen, renames it where it is opened, moves its entries and takes it away with what only it opened', () => {

  const start = recipe.open(h650File());
  const denon = { device: start.devices[2]!.id! };
  const stated = recipe.setScreen(start, denon, [{ device: denon.device, command: 'Mute' }]).document;

  // Added: the subscreen last among the Denon's, and the entry opening it last on the screen.
  const added = kept(stated, () => recipe.addSubscreen(stated, denon, {
    name: 'Inputs', screen: [{ device: denon.device, command: 'InputCbl/Sat' }, { device: denon.device, command: 'InputGame1' }],
  })).document;
  assert.deepEqual(added.devices[2]!.screen, [{ device: 'Denon', command: 'Mute' }, { subscreen: 'Inputs' }]);
  assert.deepEqual(atSubscreens(added), []);

  // One opened from it, nested.
  const nested = kept(added, () => recipe.addSubscreen(added, denon, { name: 'Games', screen: [{ device: denon.device, command: 'InputGame2' }] }, 'Inputs')).document;
  assert.deepEqual(nested.devices[2]!.subscreens!.map((one) => [one.name, one.screen.length]), [['Inputs', 3], ['Games', 1]]);
  assert.deepEqual(atSubscreens(nested), []);

  // Renamed: the entry opening it follows.
  const renamed = kept(nested, () => recipe.setSubscreen(nested, denon, 'Inputs', { name: 'Sources' })).document;
  assert.deepEqual(renamed.devices[2]!.screen, [{ device: 'Denon', command: 'Mute' }, { subscreen: 'Sources' }]);
  assert.equal(JSON.stringify(renamed.devices[2]).includes('"Inputs"'), false);

  // An entry moved from the subscreen to the screen, and the control: moved back it is the document before.
  const moved = kept(renamed, () => recipe.moveEntry(renamed, denon, { subscreen: 'Sources', item: 0 }, { item: 0 })).document;
  assert.deepEqual(moved.devices[2]!.screen!.map((one) => ('subscreen' in one ? one.subscreen : one.command)), ['InputCbl/Sat', 'Mute', 'Sources']);
  assert.deepEqual(recipe.moveEntry(moved, denon, { item: 0 }, { subscreen: 'Sources', item: 0 }).document, renamed);

  // A move leaving a subscreen with no way back: the entry opening Sources moved onto Games, which Sources opens.
  assert.deepEqual(
    refused(() => recipe.moveEntry(renamed, denon, { item: 1 }, { subscreen: 'Games', item: 0 })),
    ['invalid', { kind: 'screen-item', owner: denon, item: 0, subscreen: 'Games' }],
  );

  // Removed: the entry opening it goes and so does Games, opened from it alone, each an effect.
  const removal = kept(renamed, () => recipe.removeSubscreen(renamed, denon, 'Sources'));
  assert.deepEqual(removal.document.devices[2]!.screen, [{ device: 'Denon', command: 'Mute' }]);
  assert.equal(removal.document.devices[2]!.subscreens, undefined);
  assert.deepEqual(removal.effects.map((one) => one.place), [
    { kind: 'screen-item', owner: denon, item: 1 },
    { kind: 'subscreen', owner: denon, subscreen: 'Games' },
  ]);

  // Refused: a second subscreen of a name, one the owner lacks, and one opened from a screen its model lays out.
  assert.deepEqual(refused(() => recipe.addSubscreen(added, denon, { name: 'Inputs' })), ['invalid', { kind: 'subscreen', owner: denon, subscreen: 'Inputs' }]);
  assert.deepEqual(refused(() => recipe.setSubscreen(added, denon, 'Setup', { name: 'X' })), ['unknown', { kind: 'subscreen', owner: denon, subscreen: 'Setup' }]);
  assert.deepEqual(refused(() => recipe.setScreen(stated, denon, [{ subscreen: 'Setup' }])), ['unknown', { kind: 'screen-item', owner: denon, item: 0 }]);
  assert.deepEqual(refused(() => recipe.addSubscreen(start, denon, { name: 'Inputs' })), ['invalid', { kind: 'subscreen', owner: denon, subscreen: 'Inputs' }]);

});

test('the toolkit gives a subscreen a colour of its own, keeps it through a rename and takes it away, and refuses one that is no #rrggbb', () => {

  const start = recipe.open(h650File());
  const denon = { device: start.devices[2]!.id! };
  const stated = recipe.setScreen(start, denon, [{ device: denon.device, command: 'Mute' }]).document;

  // Added with a colour, and the control: added without one states none, so its family derives one.
  const added = kept(stated, () => recipe.addSubscreen(stated, denon, {
    name: 'Inputs', screen: [{ device: denon.device, command: 'InputGame1' }], colour: '#2e7d32',
  })).document;
  assert.equal(added.devices[2]!.subscreens![0]!.colour, '#2e7d32');
  const plain = recipe.addSubscreen(stated, denon, { name: 'Inputs' }).document;
  assert.equal('colour' in plain.devices[2]!.subscreens![0]!, false);

  // Changed, kept through a rename and through new entries, and taken away by null.
  const changed = kept(added, () => recipe.setSubscreen(added, denon, 'Inputs', { colour: '#203040' })).document;
  assert.equal(changed.devices[2]!.subscreens![0]!.colour, '#203040');
  const renamed = kept(changed, () => recipe.setSubscreen(changed, denon, 'Inputs', {
    name: 'Sources', screen: [{ device: denon.device, command: 'InputTuner' }],
  })).document;
  assert.deepEqual(renamed.devices[2]!.subscreens![0], { name: 'Sources', screen: [{ device: 'Denon', command: 'InputTuner' }], colour: '#203040' });
  const taken = kept(renamed, () => recipe.setSubscreen(renamed, denon, 'Sources', { colour: null })).document;
  assert.equal('colour' in taken.devices[2]!.subscreens![0]!, false);

  // Refused: a colour that is no #rrggbb, by the reader's own words, at the subscreen.
  assert.deepEqual(refused(() => recipe.setSubscreen(added, denon, 'Inputs', { colour: 'green' })), ['invalid', { kind: 'subscreen', owner: denon, subscreen: 'Inputs' }]);
  assert.deepEqual(refused(() => recipe.addSubscreen(stated, denon, { name: 'Inputs', colour: '#2e7d3' })), ['invalid', { kind: 'subscreen', owner: denon, subscreen: 'Inputs' }]);

});

test('a subscreen is built on the Harmony One and not on the Harmony Touch, and a Harmony 300 has no screen to add one to', () => {

  const organised = denonOrganised();
  const waitsOn = (model: Record<string, unknown>): string[] => {
    const json = copy(organised);
    json.model = model;
    delete json.choices;
    delete json.settings;
    return unbuiltFields(readRecipe(json)).filter((one) => /subscreen/.test(one.where)).map((one) => one.where);
  };

  // The Harmony Touch has no form for a subscreen, so each place that states one waits on it.
  assert.deepEqual(waitsOn({ name: 'Harmony Touch' }), [
    'the device Denon\'s screen item 2, opening the subscreen Inputs',
    'the device Denon\'s screen item 3, opening the subscreen Sound',
    'the device Denon\'s subscreens',
  ]);

  // The Harmony One builds one as its favourites page is compiled, so the same document waits on nothing there.
  assert.deepEqual(waitsOn({ name: 'Harmony One', skin: 54 }), []);
  // A subscreen's own colour is built there too, its screen filled with it, `onesubscreencolours.test.ts`, and on the
  // Harmony 650; the Harmony Touch has no form for it, the control.
  organised.devices[2].subscreens[1].colour = '#2e7d32';
  assert.deepEqual(waitsOn({ name: 'Harmony One', skin: 54 }), []);
  assert.deepEqual(waitsOn({ name: 'Harmony 650', skin: 72 }), []);
  assert.ok(waitsOn({ name: 'Harmony Touch' }).includes('the device Denon\'s subscreen Sound\'s colour'));
  delete organised.devices[2].subscreens[1].colour;

  // The Harmony 300 has no screen, so there is nothing to open a subscreen from.
  const h300 = recipe.create({ name: 'Harmony 300' });
  const tv = recipe.open(h650File()).devices[0]!;
  const withTv = recipe.addDevice(h300, { name: 'Television', device: { source: 'test', entry: tv.device, definition: copy(tv.definition!), protocols: copy(recipe.open(h650File()).protocols ?? []) } }).document;
  assert.deepEqual(refused(() => recipe.addSubscreen(withTv, { device: 'd1' }, { name: 'Inputs' })), ['not-on-this-model', { kind: 'device', device: 'd1' }]);

});
