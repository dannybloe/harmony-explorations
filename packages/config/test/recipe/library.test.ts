/**
 * **A person's device library, a shelf of copies**: the namespace `library` on the main entry.
 *
 * **What is claimed, on the Harmony One's reference document, with nothing attached and no archive**:
 *
 * * **A round trip changes nothing**: a device of the reference put on the shelf, the entry copied onto a fresh
 *   document and that copy put on the shelf again gives an entry of the same content and the same version, the copy
 *   compares equal to the entry, and the entry checks clean. The copy holds the definition, the protocol definitions
 *   its codes are written in, and the note of the entry and version it was copied from; the name in the document is
 *   the entry's, or the one given.
 * * **The comparison's outcomes**, each on one device: equal right after a copy; behind once the entry has a new
 *   version and the document's device is as it was copied; changed here once the device is changed in the document
 *   and the entry is not; changed on both sides when both moved; and different for a device that notes no entry. What
 *   differs is named by command: the command whose sending was changed, the command only the document has.
 * * **Which are behind**, over two documents: the one holding the copy of the earlier version is listed with its
 *   device and the entry, the one holding the newer version is not, and a device noting an entry the shelf no longer
 *   holds is not.
 * * **A foreign document's device, which notes nothing**: one equal to an entry is found on the shelf by its content,
 *   and one that differs in one learned code is not on the shelf and has that entry nearest, the learned code named as
 *   the one difference. Putting the equal one on the shelf again is not refused: equal content is an offer.
 * * **Each code keeps its origin**: an entry mixing the archive's codes with a learned code and a keycode typed by
 *   hand, each code's source stated, comes back off a document with every source as it was; a code whose source was
 *   never recorded stays without one; and the same code with another origin is a difference named `origin`.
 * * **The note changes no built byte**: the reference built gives the same bytes with a note on every device as
 *   without, with our record and without, so a document that never met the library builds as before. Slow tier.
 * * **The note is no change of what a remote holds**: our record's checksum leaves the note out, so a document whose
 *   device was put on the shelf as a new version, then as an entry of its own, or that holds no note at all, matches the
 *   record of the document as built, `same-document`, while a rename of the device or a code changed is `changed-since`
 *   and another document of the same content `another-document`. The Harmony Touch's documents carry no record, and
 *   the six built from the Touch's reference are the same with a note on every device as without; that held before the
 *   note was left out of the checksum too, since no build reads the note.
 * * **The check's refusals**, each in plain words: a member an entry has not, a member of the document's own on the
 *   entry's device, no definition, a version that is not the fingerprint, a keycode naming no protocol the entry
 *   carries of a family our rhythm table does not rebuild, while one it rebuilds is no problem, a name that is not a
 *   text, and a device the document's reader refuses; a valid entry checks clean, and `open` refuses an invalid one
 *   naming its first problem.
 * * **A device kept on a configuration's own codes** is named by its place in that configuration: copied onto a
 *   document that already holds another device of that place name, it is given the next free one and still compares
 *   equal to its entry.
 * * **Two entries of one catalogue device in one document**, the LG TV and a variant of it whose definition sends
 *   another code on Info and has an Ambilight: the second is carried under a number of its own, `#2` on its catalogue
 *   device and its codeset, the check lists nothing, each compares equal to its own entry, only the one whose entry
 *   moved on is behind, putting it back on the shelf gives its entry's content under the catalogue's names, and adding,
 *   copying or fetching the variant's definition again keeps the number. Built, the Harmony One holds each device with
 *   as many codes as it holds built alone, and the Harmony Touch's device list holds each with its own commands, the
 *   variant's Info sending the code of Exit. A document written by hand with two definitions under one name is listed
 *   by the check and refused by the build in the same words. Slow tier for the builds.
 * * **A device's own layout travels with its entry, as a start**: the Denon arranged on the Harmony One, three keys and
 *   a screen of two entries, goes on the shelf with that layout under the model's name and comes back whole on a Harmony
 *   One, the copy equal to its entry and the entry the same version when put on again. On a Harmony 650 the three keys
 *   and the screen carry and its colour keys stay its default; on a Harmony Touch the SkipBack key it has not is left
 *   and reported. Arranged again on the 650 with a colour key, a Harmony 700 takes the 650's layout, the same family's,
 *   and a Harmony One its own. The layout is content: a key given back in the document is changed here with the layout
 *   alone named, the entry's layout changed is behind, a code and the layout changed name both, and a change of the
 *   layout on another model moves no Harmony One document. A foreign document's device arranged otherwise is not on the
 *   shelf, its nearest entry differing in the layout alone. An entry with no layout behaves as before: none kept, none
 *   laid, the document's own keys kept by a replacement; the arranged entry replacing that device keeps its key and lays
 *   its screen, and on a device stating neither lays the whole layout. The check lists a layout naming a command the
 *   device has not and a member a layout has not.
 * * **A replacement keeps the arrangement the setup made**: the Denon given its own Info key and a screen in the setup,
 *   replaced by the arranged entry, keeps both, nothing of the entry's laid, and differs from the entry in its layout
 *   alone, changed here and not behind. A newer version of the entry a device notes, taken onto the device as that entry
 *   laid it, lays the newer layout; a duplicate of the same content keeps the keys. The LG TV's own Info key on Netflix
 *   stays when the Denon's entry replaces it, listed as what the entry cannot serve, and the entry's screen is laid.
 *
 * **What is not claimed**: anything about a remote. The library is plain data; nothing here builds but the one slow
 * test, and nothing is written to a remote.
 *
 * Scope: the Harmony One's reference document; the library is the same for every model.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { slow } from '@freeharmony-sdk/lab';

import {
  buildFromRecipe,
  devices,
  fetchDevice,
  matchRecord,
  findDevices,
  library,
  parse,
  recipe,
  RecipeError,
  type CarriedDevice,
  type DeviceSource,
  type OurRecord,
  type Recipe,
} from '../../src/node.ts';
import { documentChecksum, recordContentOf } from '../../src/recipe/record.ts';

const REFERENCES = new URL('../references/', import.meta.url);
const BUILT_AT = '2026-11-28T09:00:00';
const ONE = { name: 'Harmony One', skin: 54 };
const ACCOUNT = JSON.parse(readFileSync(new URL('john-doe-account.json', REFERENCES), 'utf8')) as never;

/** The Harmony One's reference document, opened, so every device has its id. */
const oneTest = (): Recipe => recipe.open(JSON.parse(readFileSync(new URL('one-test.json', REFERENCES), 'utf8')));

/** A device's id in a document by its name. */
const idOf = (document: Recipe, name: string): string => document.devices.find((one) => one.name === name)!.id!;

/** A device of a document by its id. */
const deviceOf = (document: Recipe, id: string) => document.devices.find((one) => one.id === id)!;

/** A code learned off a device's own remote: a flash and a pause, and the carrier's period. */
const LEARNED = { learned: [9000, 4500, 560, 560, 560, 1690], periodNs: 26315, source: 'learned' };

/** The LG TV of the reference on the shelf, and the reference whose device now notes it. */
function lgOnShelf(): { readonly entry: library.Entry; readonly document: Recipe } {
  const document = oneTest();
  return library.putOnShelf(document, idOf(document, 'LG TV'));
}

// ---------------------------------------------------------------------------------------------------
// A round trip
// ---------------------------------------------------------------------------------------------------

test('a device put on the shelf, copied onto a document and put on again is the same entry, equal to its copy', () => {

  const { entry, document: noted } = lgOnShelf();

  assert.deepEqual(library.check(entry), []);
  assert.equal(entry.name, 'LG TV');
  assert.equal(entry.manufacturer, 'LG');
  assert.equal(entry.model, 'OLED65G26LA');
  assert.match(entry.id, /^[0-9a-f]{32}$/);
  assert.match(entry.version, /^[0-9a-f]{64}$/);
  // The protocol definitions its codes name, and no other of the document's seven.
  assert.deepEqual(entry.protocols.map((one) => one['name']), ['Toshiba 32 Bit']);
  // The document's device now notes the entry, since it equals it.
  assert.deepEqual(deviceOf(noted, idOf(noted, 'LG TV')).copiedFrom, { entry: entry.id, version: entry.version });

  const copied = library.copyOnto(recipe.create(ONE), entry, { name: 'Living room TV' });
  const device = deviceOf(copied.document, copied.device);

  assert.equal(device.name, 'Living room TV');
  assert.deepEqual(device.copiedFrom, { entry: entry.id, version: entry.version });
  assert.deepEqual(device.definition, entry.device.definition);
  assert.deepEqual(copied.document.protocols, entry.protocols);
  assert.equal(library.compare(copied.document, copied.device, entry).outcome, 'equal');

  const again = library.putOnShelf(copied.document, copied.device, { entry });

  assert.equal(again.entry.version, entry.version);
  assert.deepEqual(again.entry.device, entry.device);
  assert.deepEqual(again.entry.protocols, entry.protocols);
  assert.equal(again.entry.id, entry.id);
  assert.equal(again.entry.name, 'LG TV');

  // Every device of the reference makes the same trip.
  const reference = oneTest();
  for (const one of reference.devices) {
    const put = library.putOnShelf(reference, one.id!).entry;
    const back = library.copyOnto(recipe.create(ONE), put);
    assert.equal(library.putOnShelf(back.document, back.device).entry.version, put.version, one.name);
    assert.deepEqual(library.check(put), [], one.name);
  }

});

// ---------------------------------------------------------------------------------------------------
// Comparing
// ---------------------------------------------------------------------------------------------------

test('a device compares equal, behind, changed here, changed on both sides and different, what differs named by command', () => {

  const { entry } = lgOnShelf();
  const copied = library.copyOnto(recipe.create(ONE), entry);
  const id = copied.device;

  assert.deepEqual(library.compare(copied.document, id, entry), { outcome: 'equal', differences: [] });

  // A new version of the entry: the same device elsewhere given a learned code for a command it lacks.
  const elsewhere = library.copyOnto(recipe.create(ONE), entry);
  const taught = recipe.setDeviceCommand(elsewhere.document, elsewhere.device, 'Ambilight', { code: LEARNED }).document;
  const newer = library.putOnShelf(taught, elsewhere.device, { entry }).entry;

  assert.equal(newer.id, entry.id);
  assert.notEqual(newer.version, entry.version);
  assert.deepEqual(library.compare(copied.document, id, newer), {
    outcome: 'behind',
    differences: [{ part: 'command', command: 'Ambilight', change: 'only-on-the-shelf' }],
  });

  // Changed in the document: one command sent three times.
  const tuned = recipe.setDeviceCommand(copied.document, id, 'Mute', { sending: { copies: 3 } }).document;

  assert.deepEqual(library.compare(tuned, id, entry), {
    outcome: 'changed-here',
    differences: [{ part: 'command', command: 'Mute', change: 'sending' }],
  });
  assert.deepEqual(library.compare(tuned, id, newer), {
    outcome: 'changed-on-both-sides',
    differences: [
      { part: 'command', command: 'Ambilight', change: 'only-on-the-shelf' },
      { part: 'command', command: 'Mute', change: 'sending' },
    ],
  });

  // The reference's own Plasma notes no entry, so against the LG TV's it is merely different.
  const reference = oneTest();
  const plasma = library.compare(reference, idOf(reference, 'Plasma'), entry);

  assert.equal(plasma.outcome, 'different');
  assert.deepEqual(plasma.differences.slice(0, 2), [{ part: 'catalogue-device' }, { part: 'record' }]);
  assert.ok(plasma.differences.some((one) => one.part === 'command' && one.command === 'Netflix' && one.change === 'only-on-the-shelf'));
  assert.ok(plasma.differences.some((one) => one.part === 'command' && one.command === 'Teletext' && one.change === 'only-in-document'));

});

test('which are behind: the document holding the earlier version is listed, the newer one and a deleted entry are not', () => {

  const { entry } = lgOnShelf();
  const older = library.copyOnto(recipe.create(ONE), entry);
  const changed = recipe.setDeviceCommand(older.document, older.device, 'Ambilight', { code: LEARNED }).document;
  const newer = library.putOnShelf(changed, older.device, { entry });

  // The second document now holds the newer version and notes it; the first still holds the copy of the earlier one.
  assert.deepEqual(library.behind([older.document, newer.document], [newer.entry]), [{
    document: 0,
    documentId: older.document.id!,
    device: older.device,
    entry: entry.id,
    outcome: 'behind',
  }]);

  // Deleting an entry changes no document, and nothing is behind an entry that is gone.
  assert.deepEqual(library.behind([older.document, newer.document], []), []);

});

// ---------------------------------------------------------------------------------------------------
// A foreign document
// ---------------------------------------------------------------------------------------------------

test('a foreign device that notes nothing is found on the shelf by its content, and one that differs has its nearest entry', () => {

  const { entry } = lgOnShelf();
  const shelf = [entry];

  // Somebody else's document: the same reference, opened apart, so its devices note no entry.
  const foreign = oneTest();
  const lg = idOf(foreign, 'LG TV');

  assert.equal(deviceOf(foreign, lg).copiedFrom, undefined);
  assert.deepEqual(library.onShelf(foreign, lg, shelf), [entry.id]);
  assert.ok(!library.notOnShelf(foreign, shelf).some((one) => one.device === lg));

  // Equal content is an offer, never a block: it goes on again as an entry of its own when asked.
  const twice = library.putOnShelf(foreign, lg).entry;

  assert.notEqual(twice.id, entry.id);
  assert.equal(twice.version, entry.version);

  // The same device taught one more code differs from the entry in that code alone, and has the entry nearest.
  const taught = recipe.setDeviceCommand(foreign, lg, 'Ambilight', { code: LEARNED }).document;
  const missing = library.notOnShelf(taught, shelf);
  const its = missing.find((one) => one.device === lg);

  assert.deepEqual(its, {
    device: lg,
    nearest: { entry: entry.id, differences: [{ part: 'command', command: 'Ambilight', change: 'only-in-document' }] },
  });
  assert.deepEqual(library.onShelf(taught, lg, shelf), []);
  // Every other device of the document is listed too, none of them near the LG TV's entry but the one of its codes.
  assert.equal(missing.length, taught.devices.length);
  assert.deepEqual(missing.filter((one) => one.nearest !== undefined).map((one) => one.device), [lg]);

});

test('a device\'s version is its entry\'s: the same device elsewhere and under another name has it, a code more does not', () => {

  const { entry } = lgOnShelf();
  const document = oneTest();
  const lg = idOf(document, 'LG TV');

  // The version an entry made of the device would have, which the shelf's own entry has.
  assert.equal(library.deviceVersion(document, lg), entry.version);

  // A name is not content: renamed, the device keeps its version.
  const renamed = recipe.setDevice(document, lg, { name: 'Television' }).document;
  assert.equal(library.deviceVersion(renamed, lg), entry.version);

  // The control: taught one more code, the device is another version, and every other device of the document is too.
  const taught = recipe.setDeviceCommand(document, lg, 'Ambilight', { code: LEARNED }).document;
  assert.notEqual(library.deviceVersion(taught, lg), entry.version);
  const others = document.devices.filter((one) => one.id !== lg).map((one) => library.deviceVersion(document, one.id!));
  assert.ok(!others.includes(entry.version));

});

// ---------------------------------------------------------------------------------------------------
// Origins
// ---------------------------------------------------------------------------------------------------

test('an entry mixing the archive\'s codes, a learned code and a typed one keeps each code\'s origin through a document', () => {

  const document = oneTest();
  const lg = idOf(document, 'LG TV');
  const typed = { keycode: 'G:Toshiba 32 Bit:(0x20DF9E61)(Repeat)():3', source: 'typed' };
  let mixed = recipe.setDeviceCommand(document, lg, 'Ambilight', { code: LEARNED }).document;

  mixed = recipe.setDeviceCommand(mixed, lg, 'Mute', { code: typed }).document;
  // A code whose origin was never recorded: it stays without one.
  mixed = recipe.setDeviceCommand(mixed, lg, 'Info', { code: { keycode: typed.keycode } }).document;

  const entry = library.putOnShelf(mixed, lg).entry;

  assert.equal(entry.device.definition.source, undefined, 'the reference was written before the source was');
  assert.deepEqual(entry.device.commands, {
    Ambilight: { code: LEARNED },
    Info: { code: { keycode: typed.keycode } },
    Mute: { code: typed },
  });

  const back = library.copyOnto(recipe.create(ONE), entry);

  assert.deepEqual(deviceOf(back.document, back.device).commands, entry.device.commands);
  assert.equal(library.compare(back.document, back.device, entry).outcome, 'equal');

  // The same code from somewhere else is a difference of its origin alone.
  const otherwise = recipe.setDeviceCommand(back.document, back.device, 'Mute', { code: { ...typed, source: 'learned' } }).document;

  assert.deepEqual(library.compare(otherwise, back.device, entry).differences, [{ part: 'command', command: 'Mute', change: 'origin' }]);

});

// ---------------------------------------------------------------------------------------------------
// The note and the build
// ---------------------------------------------------------------------------------------------------

test('a document builds the same bytes with a note on every device as without one, with our record and without', slow(), () => {

  const plain = oneTest();
  let noted = plain;

  for (const device of plain.devices) noted = library.putOnShelf(noted, device.id!).document;

  assert.ok(noted.devices.every((one) => one.copiedFrom !== undefined));

  const without = buildFromRecipe(plain, { builtAt: BUILT_AT, record: false });
  const withNote = buildFromRecipe(noted, { builtAt: BUILT_AT, record: false });

  assert.equal(without.kind, 'configuration');
  assert.equal(withNote.kind, 'configuration');
  assert.deepEqual(withNote.kind === 'configuration' && withNote.bytes, without.kind === 'configuration' && without.bytes);

  // With our record too: the note is left out of the checksum it states, so the bytes are the same.
  const recorded = [buildFromRecipe(plain, { builtAt: BUILT_AT }), buildFromRecipe(noted, { builtAt: BUILT_AT })];
  const checksums = recorded.map((one) => (one.kind === 'configuration' ? one.record?.checksum : undefined));
  const bytes = recorded.map((one) => (one.kind === 'configuration' ? one.bytes : undefined));

  assert.match(checksums[0]!, /^[0-9a-f]{64}$/);
  assert.equal(checksums[0], checksums[1]);
  assert.deepEqual(bytes[1], bytes[0]);

});

test('the note is no change of what a remote holds: shelving, renaming an entry or a new note match the same record', () => {

  // A document with one device copied from the shelf, and the record its build carries, built with nothing to build.
  const { entry } = lgOnShelf();
  const copied = library.copyOnto(recipe.create(ONE), entry);
  const record = recordContentOf(copied.document, copied.document);
  const held = { kind: 'record', version: 2, sdkVersion: 'test', ...record } as OurRecord;

  assert.equal(matchRecord(held, copied.document), 'same-document');

  // Put on the shelf as a new version, then as an entry of its own, and the same content taken from a duplicate of the
  // entry, renamed: the same document each time, though the note is another.
  const asVersion = library.putOnShelf(copied.document, copied.device, { entry }).document;
  const asOwn = library.putOnShelf(asVersion, copied.device, { name: 'Living room TV' });
  const twin = library.rename(library.duplicate(asOwn.entry, 'Twin'), 'Bedroom TV');
  const taken = library.replace(asOwn.document, copied.device, twin).document;
  const elsewhere = library.copyOnto(recipe.create(ONE), twin).document;

  assert.notDeepEqual(deviceOf(asOwn.document, copied.device).copiedFrom, deviceOf(copied.document, copied.device).copiedFrom);
  assert.equal(matchRecord(held, asVersion), 'same-document');
  assert.equal(matchRecord(held, asOwn.document), 'same-document');
  assert.equal(deviceOf(taken, copied.device).copiedFrom!.entry, twin.id);
  assert.equal(matchRecord(held, taken), 'same-document');
  assert.equal(documentChecksum(taken), record.checksum);
  // A document without the note at all is the same document too, as a device the library never met.
  const { copiedFrom: _note, ...bare } = deviceOf(copied.document, copied.device);

  assert.equal(matchRecord(held, { ...copied.document, devices: [bare] }), 'same-document');
  // Another document with the same content is another document: its id is another, as before.
  assert.equal(matchRecord(held, elsewhere), 'another-document');

  // The controls: everything else of the document still counts, the device's name and one of its codes.
  const otherName = recipe.setDevice(asOwn.document, copied.device, { name: 'Bedroom TV' }).document;
  const otherCode = recipe.setDeviceCommand(asOwn.document, copied.device, 'Mute', { code: LEARNED }).document;

  assert.equal(matchRecord(held, otherName), 'changed-since');
  assert.equal(matchRecord(held, otherCode), 'changed-since');

});

test('the Harmony Touch\'s documents built from a document are the same with a note on every device as without one', () => {

  const plain = recipe.open(JSON.parse(readFileSync(new URL('touch-test.json', REFERENCES), 'utf8')));
  let noted = plain;

  for (const device of plain.devices) noted = library.putOnShelf(noted, device.id!).document;

  assert.ok(noted.devices.every((one) => one.copiedFrom !== undefined));

  const without = buildFromRecipe(plain, { builtAt: BUILT_AT, account: ACCOUNT });
  const withNote = buildFromRecipe(noted, { builtAt: BUILT_AT, account: ACCOUNT });

  assert.equal(without.kind, 'documents');
  assert.deepEqual(withNote, without);

});

// ---------------------------------------------------------------------------------------------------
// The check
// ---------------------------------------------------------------------------------------------------

test('the check lists each problem of an entry in plain words, and a valid one has none', () => {

  const { entry } = lgOnShelf();
  const problems = (changed: unknown): string[] => library.check(changed).map((one) => `${one.where}: ${one.message}`);

  assert.deepEqual(problems(entry), []);
  assert.deepEqual(problems('LG TV'), [
    'the entry: it is not an entry: an object with an id, a name, a manufacturer, a model, a version, a device and its protocols',
  ]);
  assert.deepEqual(problems({ ...entry, colour: 'red' }), ['colour: an entry has no member colour']);
  assert.deepEqual(problems({ ...entry, name: '' }), ['name: the entry\'s name is not a text']);
  assert.deepEqual(problems({ ...entry, device: { ...entry.device, keys: [] } }), [
    'device: an entry\'s device has no member keys: its place in a setup is the document\'s, its own keys and screen are the entry\'s layouts, and anything else is no member of a device',
  ]);

  const { definition: _definition, ...bare } = entry.device;

  assert.deepEqual(problems({ ...entry, device: bare }), [
    'device: the entry\'s device carries no definition, and an entry is a whole definition',
  ]);
  assert.deepEqual(problems({ ...entry, version: '0'.repeat(64) }), [
    'version: the version is not the fingerprint of the entry\'s content, so the content changed without a new version',
  ]);
  // With no definition carried, a code our rhythm table rebuilds is no problem, as a code of Logitech's service is,
  // which comes with none: every code of the LG TV is of a family the table rebuilds, so only the fingerprint, which
  // covers the definitions carried, is wrong.
  assert.deepEqual(problems({ ...entry, protocols: [] }), [
    'version: the version is not the fingerprint of the entry\'s content, so the content changed without a new version',
  ]);

  // A code of a family the table does not rebuild and no definition carried is listed.
  const strange = { name: 'Strange', keycode: 'G:Nowhere 9 Bit:(0x1)()():1' };
  const definition = entry.device.definition;
  const withStrange = {
    ...entry,
    device: {
      ...entry.device,
      definition: { ...definition, commands: [...definition.commands, strange] },
    },
  };

  assert.deepEqual(problems(withStrange), [
    'command Strange: its code G:Nowhere 9 Bit:(0x1)()():1 names no protocol definition the entry carries, and our rhythm table does not rebuild it',
  ]);
  assert.deepEqual(problems({ ...entry, device: { ...entry.device, timing: { interKeyDelay: -1 } } }).length, 1);

  assert.throws(() => library.open({ ...entry, colour: 'red' }), (error: unknown) => error instanceof RecipeError
    && error.message === 'the entry\'s colour: an entry has no member colour');
  assert.deepEqual(library.open(JSON.parse(JSON.stringify(entry))), entry);

});

// ---------------------------------------------------------------------------------------------------
// Placing an entry in a document
// ---------------------------------------------------------------------------------------------------

test('a device kept on a configuration\'s codes is given a free place name in a document, and so is a second catalogue definition', () => {

  const kept = (model: string, code: number[]): Recipe => recipe.open({
    version: 2,
    model: ONE,
    devices: [{
      name: model,
      device: 'configuration/0',
      definition: {
        record: { manufacturer: 'configuration', model, globalDeviceId: 0, deviceType: 0, codeset: 'configuration 0', power: { type: 'none' } },
        commands: [],
        source: 'configuration',
      },
      commands: { Power: { code: { learned: code, periodNs: 26315, source: 'configuration' } } },
    }],
    activities: [],
  });

  const first = kept('Amplifier', [9000, 4500, 560]);
  const entry = library.putOnShelf(first, first.devices[0]!.id!).entry;

  assert.equal(entry.manufacturer, '', 'a kept device names no manufacturer');
  assert.equal(entry.model, '');

  // A document of another remote taken over, whose own first kept device has the same place name.
  const second = kept('Projector', [3400, 1700, 420]);
  const copied = library.copyOnto(second, entry);
  const device = deviceOf(copied.document, copied.device);

  assert.equal(device.device, 'configuration/1');
  assert.equal(device.definition!.record['codeset'], 'configuration 1');
  assert.equal(library.compare(copied.document, copied.device, entry).outcome, 'equal');

  // A catalogue device whose definition differs from the one the document carries is carried under a number of its own.
  const { entry: lgEntry } = lgOnShelf();
  const other = library.copyOnto(recipe.create(ONE), lgEntry);
  const variant = recipe.open({
    version: 2,
    model: ONE,
    devices: [{
      name: 'Second TV',
      ...lgEntry.device,
      definition: { ...lgEntry.device.definition, record: { ...lgEntry.device.definition.record, model: 'Other' } },
    }],
    activities: [],
    protocols: lgEntry.protocols,
  });
  const variantEntry = library.putOnShelf(variant, variant.devices[0]!.id!).entry;
  const numbered = library.copyOnto(other.document, variantEntry);

  assert.equal(deviceOf(numbered.document, numbered.device).device, `${lgEntry.device.device}#2`);
  assert.equal(library.compare(numbered.document, numbered.device, variantEntry).outcome, 'equal');

});

// ---------------------------------------------------------------------------------------------------
// Two entries of one catalogue device in one document
// ---------------------------------------------------------------------------------------------------

/**
 * The LG TV of the reference on the shelf, and a variant of it on the shelf beside it: the same catalogue device with a
 * definition of its own, its Info sending the code of its Exit and an Ambilight it sends the code of its Home with, as a
 * person keeps a second set whose codes differ.
 */
function lgAndVariant(): { readonly entry: library.Entry; readonly variant: library.Entry } {

  const { entry } = lgOnShelf();
  const commands = entry.device.definition.commands;
  const keycodeOf = (name: string): string => commands.find((one) => one.name === name)!.keycode;
  const definition = {
    ...entry.device.definition,
    commands: [
      ...commands.map((one) => (one.name === 'Info' ? { name: 'Info', keycode: keycodeOf('Exit') } : one)),
      { name: 'Ambilight', keycode: keycodeOf('Home') },
    ],
  };
  const document = recipe.open({
    version: 2,
    model: ONE,
    devices: [{ name: 'Bedroom TV', ...entry.device, definition }],
    activities: [],
    protocols: entry.protocols,
  });

  return { entry, variant: library.putOnShelf(document, document.devices[0]!.id!).entry };

}

/** Both entries copied onto a fresh document of `model`: the entry as the Living TV, the variant as the Bedroom TV. */
function bothOnto(model: Recipe['model']) {

  const { entry, variant } = lgAndVariant();
  const living = library.copyOnto(recipe.create(model), entry, { name: 'Living TV' });
  const bedroom = library.copyOnto(living.document, variant, { name: 'Bedroom TV' });

  return {
    entry,
    variant,
    document: bedroom.document,
    living: living.device,
    bedroom: bedroom.device,
  };

}

test('two entries of one catalogue device go into one document, each keeping its own definition, and the check passes', () => {

  const { entry, variant, document, living, bedroom } = bothOnto(ONE);

  assert.equal(variant.device.device, entry.device.device, 'one catalogue device');
  assert.notEqual(variant.version, entry.version);

  // The first keeps the catalogue's names; the second is carried under a number of its own, its codeset numbered alike.
  const codeset = String(entry.device.definition.record['codeset']);

  assert.equal(deviceOf(document, living).device, 'LG/OLED65G26LA');
  assert.equal(deviceOf(document, bedroom).device, 'LG/OLED65G26LA#2');
  assert.equal(deviceOf(document, living).definition!.record['codeset'], codeset);
  assert.equal(deviceOf(document, bedroom).definition!.record['codeset'], `${codeset}#2`);
  assert.deepEqual(deviceOf(document, bedroom).definition!.commands, variant.device.definition.commands);

  // The check lists nothing, and an application is told the catalogue device each is, without the number.
  assert.deepEqual(recipe.check(document), []);
  assert.deepEqual(recipe.devices(document).map((one) => [one.entry, one.model]), [
    ['LG/OLED65G26LA', 'OLED65G26LA'],
    ['LG/OLED65G26LA', 'OLED65G26LA'],
  ]);

  // Each follows its own entry: equal to it, different from the other's.
  assert.equal(library.compare(document, living, entry).outcome, 'equal');
  assert.equal(library.compare(document, bedroom, variant).outcome, 'equal');
  assert.equal(library.compare(document, bedroom, entry).outcome, 'different');
  assert.deepEqual(library.onShelf(document, bedroom, [entry, variant]), [variant.id]);

  // Put back on the shelf, the second is its entry's content again, under the catalogue's names.
  const back = library.putOnShelf(document, bedroom, { entry: variant }).entry;

  assert.equal(back.version, variant.version);
  assert.equal(back.device.device, 'LG/OLED65G26LA');

  // A third copy of either entry shares the name already carrying its definition rather than taking a new one.
  const third = library.copyOnto(document, variant, { name: 'Kitchen TV' });

  assert.equal(deviceOf(third.document, third.device).device, 'LG/OLED65G26LA#2');

  // Fetched again from the catalogue, the second keeps its number.
  const fetched = {
    source: 'archive',
    entry: 'LG/OLED65G26LA',
    definition: { record: variant.device.definition.record, commands: variant.device.definition.commands },
    protocols: variant.protocols,
    release: '20261201',
  };
  const refreshed = recipe.refreshDevice(document, bedroom, fetched).document;

  assert.equal(deviceOf(refreshed, bedroom).definition!.record['codeset'], `${codeset}#2`);
  assert.deepEqual(recipe.check(refreshed), []);

  // Added from the catalogue as a device of its own, the variant's definition takes the name already carrying it.
  const added = recipe.addDevice(document, { name: 'Study TV', device: fetched }).document;

  assert.equal(added.devices.at(-1)!.device, 'LG/OLED65G26LA#2');
  assert.deepEqual(recipe.check(added), []);

});

test('which are behind follows each of the two devices\' own entry', () => {

  const { entry, variant, document, living, bedroom } = bothOnto(ONE);

  // The variant taught one more code elsewhere: only the Bedroom TV is behind it, and the Living TV's entry is as it was.
  const elsewhere = library.copyOnto(recipe.create(ONE), variant);
  const taught = recipe.setDeviceCommand(elsewhere.document, elsewhere.device, 'Netflix', { code: LEARNED }).document;
  const newer = library.putOnShelf(taught, elsewhere.device, { entry: variant }).entry;

  assert.deepEqual(library.compare(document, bedroom, newer), {
    outcome: 'behind',
    differences: [{ part: 'command', command: 'Netflix', change: 'code' }],
  });
  assert.equal(library.compare(document, living, entry).outcome, 'equal');
  assert.deepEqual(library.behind([document], [entry, newer]), [{
    document: 0,
    documentId: document.id!,
    device: bedroom,
    entry: variant.id,
    outcome: 'behind',
  }]);

  // Taken into the document, the Bedroom TV holds the newer version and keeps its number; the Living TV is untouched.
  const replaced = library.replace(document, bedroom, newer).document;

  assert.equal(deviceOf(replaced, bedroom).device, 'LG/OLED65G26LA#2');
  assert.deepEqual(deviceOf(replaced, living), deviceOf(document, living));
  assert.deepEqual(library.behind([replaced], [entry, newer]), []);

});

test('two devices carrying different definitions under one name are listed by the check and refused by the build in the same words', () => {

  const { entry, variant } = lgAndVariant();
  const document = recipe.open({
    version: 2,
    model: ONE,
    devices: [
      { name: 'Living TV', ...entry.device },
      { name: 'Bedroom TV', ...variant.device },
    ],
    activities: [],
    protocols: entry.protocols,
  });
  const message = 'Bedroom TV carries another definition of LG/OLED65G26LA than Living TV under the same name, and a build would '
    + 'serve both the same one: a second definition of one catalogue device is carried under a number of its own, as copying it from the library names it';

  assert.deepEqual(recipe.check(document), [{
    severity: 'error',
    code: 'invalid',
    place: { kind: 'device', device: document.devices[1]!.id! },
    message,
  }]);
  assert.throws(() => buildFromRecipe(document, { builtAt: BUILT_AT, record: false }), (error: unknown) => error instanceof RecipeError
    && error.message === message);

});

test('two entries of one catalogue device build as two devices with their own codes, on the Harmony One and the Touch', slow(), () => {

  // The Harmony One: each device holds as many codes as it does built alone, the variant's one more.
  const alone = (entry: library.Entry): number => {
    const built = buildFromRecipe(library.copyOnto(recipe.create(ONE), entry).document, { builtAt: BUILT_AT, record: false });
    return built.kind === 'configuration' ? devices(parse(built.bytes))[0]!.codes : -1;
  };
  const one = bothOnto(ONE);
  const built = buildFromRecipe(one.document, { builtAt: BUILT_AT, record: false });

  assert.equal(built.kind, 'configuration');

  const held = built.kind === 'configuration' ? devices(parse(built.bytes)).map((one) => [one.name, one.codes]) : [];

  // Each built alone once, and both claims read off the two counts.
  const [entryAlone, variantAlone] = [alone(one.entry), alone(one.variant)];

  assert.deepEqual(held, [['Living_TV', entryAlone], ['Bedroom_TV', variantAlone]]);
  assert.equal(variantAlone, entryAlone + 1);

  // The Harmony Touch: each device's record holds its own commands, the variant's Ambilight and its Info sending Exit's code.
  const touch = bothOnto({ name: 'Harmony Touch' });
  const documents = buildFromRecipe(touch.document, { builtAt: BUILT_AT, account: ACCOUNT });

  assert.equal(documents.kind, 'documents');

  const listed = documents.kind === 'documents' ? documents.documents.DeviceList!.DevicesWithFeatures : [];
  const commandsOf = (name: string) => listed.find((one) => one.Device.Name === name)!.Commands!;
  const keyCodeOf = (name: string, command: string) => commandsOf(name).find((one) => one.Name === command)?.KeyCode;

  assert.deepEqual(listed.map((one) => one.Device.Name), ['Living TV', 'Bedroom TV']);
  assert.equal(commandsOf('Bedroom TV').length, commandsOf('Living TV').length + 1);
  assert.ok(!commandsOf('Living TV').some((one) => one.Name === 'Ambilight'));
  assert.equal(keyCodeOf('Bedroom TV', 'Ambilight'), keyCodeOf('Living TV', 'Home'));
  assert.equal(keyCodeOf('Bedroom TV', 'Info'), keyCodeOf('Living TV', 'Exit'));
  assert.notEqual(keyCodeOf('Living TV', 'Info'), keyCodeOf('Living TV', 'Exit'));

});

// ---------------------------------------------------------------------------------------------------
// The device's own layout in device mode
// ---------------------------------------------------------------------------------------------------

const H650 = { name: 'Harmony 650' };
const H700 = { name: 'Harmony 700' };
const TOUCH = { name: 'Harmony Touch' };

/**
 * The reference's Denon with its own map arranged on the Harmony One: its Info key on +10, its SkipBack on 0, its Guide
 * key on nothing, and a screen of two entries, the first labelled; put on the shelf with that layout.
 */
function arrangedDenon(): { readonly entry: library.Entry; readonly document: Recipe; readonly denon: string } {

  let document = oneTest();
  const denon = idOf(document, 'Denon');

  document = recipe.setKey(document, { owner: { device: denon }, key: 'Info' }, { device: denon, command: '+10' }).document;
  document = recipe.setKey(document, { owner: { device: denon }, key: 'SkipBack' }, { device: denon, command: '0' }).document;
  document = recipe.setKey(document, { owner: { device: denon }, key: 'Guide' }, { nothing: true }).document;
  document = recipe.setScreen(document, { device: denon }, [
    { device: denon, command: 'Dimmer', label: 'Light' },
    { device: denon, command: 'Eco' },
  ]).document;

  const put = library.putOnShelf(document, denon);

  return { entry: put.entry, document: put.document, denon };

}

/**
 * A device's own keys stated otherwise than its model's rules work them out, the arrangement a layout carries, as
 * `[key, command or nothing]`, in the order of the keys' words: every map is whole, so the rest is what a device added
 * there gets.
 */
const keysOf = (document: Recipe, id: string): string[][] => recipe.keys(document, { device: id })
  .flatMap((one) => one.presses.filter((press) => !press.isDefault).map((press) => [one.key, 'command' in press.action ? press.action.command : 'nothing']))
  .sort((a, b) => a[0]!.localeCompare(b[0]!));

test('a device\'s own layout goes on the shelf with it and comes back whole on the same model', () => {

  const { entry, document, denon } = arrangedDenon();

  assert.deepEqual(entry.layouts, {
    'Harmony One': {
      keys: [
        { key: 'Guide', action: { nothing: true } },
        { key: 'Info', action: { command: '+10' } },
        { key: 'SkipBack', action: { command: '0' } },
      ],
      screen: [{ command: 'Dimmer', label: 'Light' }, { command: 'Eco' }],
    },
  });
  assert.deepEqual(library.check(entry), []);
  // The device put on the shelf notes the fingerprint of itself with its layout beside the entry's version.
  assert.match(deviceOf(document, denon).copiedFrom!.asCopied!, /^[0-9a-f]{64}$/);
  assert.equal(library.compare(document, denon, entry).outcome, 'equal');

  const copied = library.copyOnto(recipe.create(ONE), entry);

  assert.deepEqual(copied.laid, { from: 'Harmony One', keysLeft: [], screenLeft: false });
  assert.deepEqual(keysOf(copied.document, copied.device), [['Guide', 'nothing'], ['Info', '+10'], ['SkipBack', '0']]);
  assert.deepEqual(deviceOf(copied.document, copied.device).screen, [
    { device: 'Denon', command: 'Dimmer', label: 'Light' },
    { device: 'Denon', command: 'Eco' },
  ]);
  assert.deepEqual(recipe.check(copied.document).filter((one) => one.severity === 'error'), []);
  assert.equal(library.compare(copied.document, copied.device, entry).outcome, 'equal');

  // Put on again, the same version: the layout went round unchanged.
  assert.equal(library.putOnShelf(copied.document, copied.device, { entry }).entry.version, entry.version);

});

test('a Harmony One layout copied onto a Harmony 650 carries the keys both have, and the rest is the 650\'s default', () => {

  const { entry } = arrangedDenon();
  const copied = library.copyOnto(recipe.create(H650), entry);

  // The three keys are on the 650 too, and so is a screen; its colour keys, which the One has not, stay its default.
  assert.deepEqual(copied.laid, { from: 'Harmony One', keysLeft: [], screenLeft: false });
  assert.deepEqual(keysOf(copied.document, copied.device), [['Guide', 'nothing'], ['Info', '+10'], ['SkipBack', '0']]);
  assert.equal(deviceOf(copied.document, copied.device).screen?.length, 2);
  const red = recipe.keys(copied.document, { device: copied.device }).find((one) => one.key === 'Red')!;

  assert.ok(red.presses.length > 0 && red.presses.every((one) => one.isDefault));
  assert.equal(library.compare(copied.document, copied.device, entry).outcome, 'equal');

  // The Harmony Touch has no SkipBack key, so that one is left to its default and reported.
  const touch = library.copyOnto(recipe.create(TOUCH), entry);

  assert.deepEqual(touch.laid, {
    from: 'Harmony One',
    keysLeft: [{ key: 'SkipBack', action: { command: '0' } }],
    screenLeft: false,
  });
  assert.deepEqual(keysOf(touch.document, touch.device), [['Guide', 'nothing'], ['Info', '+10']]);
  assert.equal(library.compare(touch.document, touch.device, entry).outcome, 'equal');

  // Arranged on the 650 with a colour key and put back as a new version, it goes onto a Harmony 700 from the 650's,
  // the same family's, and onto a Harmony One from its own, the One having no colour key either way.
  let arranged = recipe.setKey(copied.document, { owner: { device: copied.device }, key: 'Red' }, { device: copied.device, command: 'Eco' }).document;

  arranged = recipe.setKey(arranged, { owner: { device: copied.device }, key: 'SkipBack' }, 'default').document;

  const both = library.putOnShelf(arranged, copied.device, { entry }).entry;

  assert.deepEqual(Object.keys(both.layouts ?? {}).sort(), ['Harmony 650', 'Harmony One']);
  assert.notEqual(both.version, entry.version);

  const seven = library.copyOnto(recipe.create(H700), both);

  assert.equal(seven.laid?.from, 'Harmony 650');
  assert.deepEqual(keysOf(seven.document, seven.device), [['Guide', 'nothing'], ['Info', '+10'], ['Red', 'Eco']]);

  const one = library.copyOnto(recipe.create(ONE), both);

  assert.equal(one.laid?.from, 'Harmony One');
  assert.deepEqual(keysOf(one.document, one.device), [['Guide', 'nothing'], ['Info', '+10'], ['SkipBack', '0']]);

});

test('the layout is content: a change is a new version, compared as a difference of its own apart from the codes', () => {

  const { entry } = arrangedDenon();
  const copied = library.copyOnto(recipe.create(ONE), entry);
  const id = copied.device;

  // Changed in the document: one key given back to the default.
  const changed = recipe.setKey(copied.document, { owner: { device: id }, key: 'Guide' }, 'default').document;

  assert.deepEqual(library.compare(changed, id, entry), { outcome: 'changed-here', differences: [{ part: 'layout' }] });

  // The entry's layout changed on the shelf: the copy as it was is behind, and the layout alone differs.
  const newer = library.putOnShelf(changed, id, { entry }).entry;

  assert.notEqual(newer.version, entry.version);
  assert.deepEqual(newer.device, entry.device, 'the codes are as they were');
  assert.deepEqual(library.compare(copied.document, id, newer), { outcome: 'behind', differences: [{ part: 'layout' }] });
  assert.deepEqual(library.behind([copied.document], [newer]).map((one) => one.outcome), ['behind']);

  // A device changed in a code and in its layout on both sides.
  const taught = recipe.setDeviceCommand(changed, id, 'Eco', { code: LEARNED }).document;

  assert.deepEqual(library.compare(taught, id, entry), {
    outcome: 'changed-here',
    differences: [{ part: 'layout' }, { part: 'command', command: 'Eco', change: 'code' }],
  });

  // A layout arranged on another model, which lays nothing else here, moves no Harmony One document.
  const onTouch = library.copyOnto(recipe.create(TOUCH), entry);
  const touchArranged = recipe.setKey(onTouch.document, { owner: { device: onTouch.device }, key: 'Dvr' }, { device: onTouch.device, command: 'Eco' }).document;
  const withTouch = library.putOnShelf(touchArranged, onTouch.device, { entry }).entry;

  assert.notEqual(withTouch.version, entry.version);
  assert.equal(library.compare(copied.document, id, withTouch).outcome, 'equal');
  assert.deepEqual(library.behind([copied.document], [withTouch]), []);

  // A foreign document holding the same device arranged otherwise is not on the shelf, the entry nearest by its layout.
  const foreign = recipe.setKey(oneTest(), { owner: { device: idOf(oneTest(), 'Denon') }, key: 'Info' }, { device: idOf(oneTest(), 'Denon'), command: '+10' }).document;
  const denon = idOf(foreign, 'Denon');

  assert.deepEqual(library.onShelf(foreign, denon, [entry]), []);
  assert.deepEqual(library.notOnShelf(foreign, [entry]).find((one) => one.device === denon), {
    device: denon,
    nearest: { entry: entry.id, differences: [{ part: 'layout' }] },
  });

});

test('an entry with no layout behaves as before: no layout kept, the default laid, the document\'s own keys kept by a replacement', () => {

  const { entry: arranged } = arrangedDenon();
  const reference = oneTest();
  const plain = library.putOnShelf(reference, idOf(reference, 'Denon')).entry;

  assert.equal(plain.layouts, undefined);
  assert.equal(plain.version, library.duplicate(plain, 'Again').version);

  const copied = library.copyOnto(recipe.create(ONE), plain);

  assert.equal(copied.laid, undefined);
  // Its map as the model's rules work it out, no key arranged.
  assert.deepEqual(keysOf(copied.document, copied.device), []);
  assert.equal(deviceOf(copied.document, copied.device).screen, undefined);
  assert.deepEqual(deviceOf(copied.document, copied.device).copiedFrom, { entry: plain.id, version: plain.version });

  // A key the person then arranges in the document is the document's, as it was: the entry says nothing about keys.
  const keyed = recipe.setKey(copied.document, { owner: { device: copied.device }, key: 'Info' }, { device: copied.device, command: '+10' }).document;

  assert.equal(library.compare(keyed, copied.device, plain).outcome, 'equal');
  assert.deepEqual(library.replace(keyed, copied.device, plain).document.devices.at(-1)!.keys, deviceOf(keyed, copied.device).keys);

  // Replaced by the arranged entry the device keeps the key the document states and takes the entry's screen, of which
  // the document states none.
  const replaced = library.replace(keyed, copied.device, arranged);

  assert.deepEqual(replaced.laid, {
    from: 'Harmony One',
    keysLeft: [],
    screenLeft: false,
    kept: ['keys'],
  });
  assert.deepEqual(keysOf(replaced.document, copied.device), [['Info', '+10']]);
  assert.equal(deviceOf(replaced.document, copied.device).screen?.length, 2);

  // A device stating no key and no screen of its own takes the whole layout.
  const bare = library.replace(copied.document, copied.device, arranged);

  assert.deepEqual(bare.laid, { from: 'Harmony One', keysLeft: [], screenLeft: false });
  assert.deepEqual(keysOf(bare.document, copied.device), [['Guide', 'nothing'], ['Info', '+10'], ['SkipBack', '0']]);
  assert.equal(library.compare(bare.document, copied.device, arranged).outcome, 'equal');

});

test('a replacement keeps the keys and screen the document arranged for the device, matched by command name', () => {

  const { entry: arranged } = arrangedDenon();

  // The reference's Denon with an arrangement of its own in this setup: its Info key on Eco and a screen of one entry.
  let document = oneTest();
  const denon = idOf(document, 'Denon');

  document = recipe.setKey(document, { owner: { device: denon }, key: 'Info' }, { device: denon, command: 'Eco' }).document;
  document = recipe.setScreen(document, { device: denon }, [{ device: denon, command: 'Dimmer' }]).document;

  const replaced = library.replace(document, denon, arranged);

  // Both kept, so nothing of the entry's layout was laid, and the device as the setup arranged it.
  assert.deepEqual(replaced.laid, {
    from: 'Harmony One',
    keysLeft: [],
    screenLeft: false,
    kept: ['keys', 'screen'],
  });
  assert.deepEqual(deviceOf(replaced.document, denon).keys, deviceOf(document, denon).keys);
  assert.deepEqual(deviceOf(replaced.document, denon).screen, deviceOf(document, denon).screen);
  assert.deepEqual(replaced.lacks, []);

  // The arrangement is the document's own: the device differs from the entry in its layout alone, and since taking
  // the entry again would keep it, the device is not behind the entry it now notes.
  assert.deepEqual(library.compare(replaced.document, denon, arranged), {
    outcome: 'changed-here',
    differences: [{ part: 'layout' }],
  });
  assert.deepEqual(library.behind([replaced.document], [arranged]), []);

  // A newer version of the entry a device notes, taken onto the device as that entry laid it, lays the newer layout:
  // the keys there are the entry's and no arrangement of the setup. Another entry, a duplicate of the same content,
  // keeps those same keys and screen, which are then what this setup holds.
  const copied = library.copyOnto(recipe.create(ONE), arranged);
  const guideBack = recipe.setKey(copied.document, { owner: { device: copied.device }, key: 'Guide' }, 'default').document;
  const newer = library.putOnShelf(guideBack, copied.device, { entry: arranged }).entry;
  const followed = library.replace(copied.document, copied.device, newer);

  assert.deepEqual(followed.laid, { from: 'Harmony One', keysLeft: [], screenLeft: false });
  assert.deepEqual(keysOf(followed.document, copied.device), [['Info', '+10'], ['SkipBack', '0']]);
  assert.equal(library.compare(followed.document, copied.device, newer).outcome, 'equal');

  const other = library.replace(copied.document, copied.device, library.duplicate(newer, 'Denon again'));

  assert.deepEqual(other.laid?.kept, ['keys', 'screen']);
  assert.deepEqual(keysOf(other.document, copied.device), [['Guide', 'nothing'], ['Info', '+10'], ['SkipBack', '0']]);

  // Another device whose own key sends a command the entry has not: the key stays and is what the entry cannot serve,
  // and the entry's screen is laid, the setup stating none for that device.
  let lgKeyed = oneTest();
  const lg = idOf(lgKeyed, 'LG TV');

  lgKeyed = recipe.setKey(lgKeyed, { owner: { device: lg }, key: 'Info' }, { device: lg, command: 'Netflix' }).document;

  const onLg = library.replace(lgKeyed, lg, arranged);

  assert.deepEqual(onLg.laid, {
    from: 'Harmony One',
    keysLeft: [],
    screenLeft: false,
    kept: ['keys'],
  });
  // The key the person arranged goes across; every other key is worked out for the Denon's commands.
  assert.deepEqual(deviceOf(onLg.document, lg).keys!.find((one) => one.key === 'Info'), { key: 'Info', action: { device: 'LG TV', command: 'Netflix' } });
  assert.deepEqual(recipe.resetKeys(onLg.document, { device: lg }).effects.map((one) => one.place), [{ kind: 'key', owner: { device: lg }, key: 'Info', press: 'short' }]);
  assert.equal(deviceOf(onLg.document, lg).screen?.length, 2);
  // The Denon has not the LG TV's inputs either, which the activities select, so those are listed too.
  assert.deepEqual(onLg.lacks.filter((one) => one.place.kind === 'key').map((one) => [one.code, one.place]), [
    ['unknown-command', { kind: 'key', owner: { device: lg }, key: 'Info' }],
  ]);

});

test('the check lists a layout naming a command the device has not, or a member a layout has not', () => {

  const { entry } = arrangedDenon();
  const problems = (layouts: unknown): string[] => library.check({ ...entry, layouts }).map((one) => `${one.where}: ${one.message}`);

  assert.deepEqual(problems({ 'Harmony One': { keys: [{ key: 'Info', action: { command: 'Teleport' } }] } }), [
    'layouts: the Harmony One\'s Info key names Teleport, which is no command of the device',
  ]);
  assert.deepEqual(problems({ 'Harmony One': { screen: [{ command: 'Teleport' }], colour: 'red' } }), [
    'layouts: the layout on the Harmony One has no member colour',
    'layouts: entry 1 of the Harmony One\'s screen names Teleport, which is no command of the device',
  ]);
  // A layout changed without a new version is caught by the version, as any content is.
  assert.deepEqual(problems({ 'Harmony One': {} }), [
    'version: the version is not the fingerprint of the entry\'s content, so the content changed without a new version',
  ]);

});

// ---------------------------------------------------------------------------------------------------
// Variants: a duplicate and a rename
// ---------------------------------------------------------------------------------------------------

test('a duplicate changes without its original, and a document follows the entry it notes alone', () => {

  const { entry: original } = lgOnShelf();
  const variant = library.duplicate(original, 'LG TV with Ambilight');

  assert.notEqual(variant.id, original.id);
  assert.equal(variant.name, 'LG TV with Ambilight');
  assert.equal(variant.version, original.version, 'the same content is the same version');
  assert.deepEqual(variant.madeFrom, { entry: original.id, version: original.version });
  assert.deepEqual(library.check(variant), []);

  // One document copied from the original, one from the duplicate.
  const fromOriginal = library.copyOnto(recipe.create(ONE), original);
  const fromVariant = library.copyOnto(recipe.create(ONE), variant);

  // The duplicate is taught a code, and only it gets a new version.
  const taught = recipe.setDeviceCommand(fromVariant.document, fromVariant.device, 'Ambilight', { code: LEARNED }).document;
  const newer = library.putOnShelf(taught, fromVariant.device, { entry: variant }).entry;

  assert.equal(newer.id, variant.id);
  assert.notEqual(newer.version, variant.version);
  assert.deepEqual(newer.madeFrom, variant.madeFrom, 'what it was made from stays as information');

  // The document copied from the original is not behind: the entry it follows did not change.
  assert.equal(library.compare(fromOriginal.document, fromOriginal.device, original).outcome, 'equal');
  assert.deepEqual(library.behind([fromOriginal.document, fromVariant.document], [original, newer]), [{
    document: 1,
    documentId: fromVariant.document.id!,
    device: fromVariant.device,
    entry: variant.id,
    outcome: 'behind',
  }]);

  // Against the duplicate the original's copy is merely different: it notes another entry.
  assert.equal(library.compare(fromOriginal.document, fromOriginal.device, newer).outcome, 'different');

});

test('a rename keeps the version, so no document is behind it, and a name with nothing in it is refused', () => {

  const { entry } = lgOnShelf();
  const copied = library.copyOnto(recipe.create(ONE), entry);
  const renamed = library.rename(entry, 'Bedroom TV');

  assert.equal(renamed.name, 'Bedroom TV');
  assert.equal(renamed.version, entry.version);
  assert.equal(renamed.id, entry.id);
  assert.equal(library.compare(copied.document, copied.device, renamed).outcome, 'equal');
  assert.deepEqual(library.behind([copied.document], [renamed]), []);
  assert.throws(() => library.rename(entry, '  '), (error: unknown) => error instanceof RecipeError
    && error.message === 'an entry\'s name is a text with something in it');

});

// ---------------------------------------------------------------------------------------------------
// Replacing a device by an entry
// ---------------------------------------------------------------------------------------------------

test('a device replaced by another entry keeps its place, and what the entry cannot serve is said first and kept', () => {

  // The reference with the LG TV's own Info key on its Netflix and Watch TV putting it on its Smart TV input, two
  // things the Panasonic plasma has not.
  let document = oneTest();
  const lg = idOf(document, 'LG TV');
  const watch = document.activities[0]!;

  document = recipe.setActivity(document, watch.id!, {
    devices: watch.devices.map((one) => ({
      device: idOf(document, one.device),
      roles: one.roles,
      ...(one.device === 'LG TV' ? { input: 'Smart TV' } : one.input === undefined ? {} : { input: one.input }),
    })),
  }).document;
  document = recipe.setKey(document, { owner: { device: lg }, key: 'Info' }, { device: lg, command: 'Netflix' }).document;

  assert.deepEqual(recipe.check(document).filter((one) => one.severity === 'error'), []);

  const plasma = library.putOnShelf(oneTest(), idOf(oneTest(), 'Plasma')).entry;
  const expected = [
    {
      severity: 'error',
      code: 'unknown-command',
      place: { kind: 'key', owner: { device: lg }, key: 'Info' },
      message: 'LG TV\'s own map gives the Info key LG TV\'s Netflix, which LG TV does not have',
    },
    {
      severity: 'error',
      code: 'unknown-input',
      place: { kind: 'activity-device', activity: watch.id!, device: lg },
      message: 'activity TV kijken switches LG TV to Smart TV, which is not one of its inputs',
    },
  ];

  // The dry answer, with nothing changed.
  const before = JSON.stringify(document);

  assert.deepEqual(library.replacing(document, lg, plasma), expected);
  assert.equal(JSON.stringify(document), before);

  const { document: replaced, lacks } = library.replace(document, lg, plasma);
  const device = deviceOf(replaced, lg);

  assert.deepEqual(lacks, expected);
  // Its place: the same id, name and own key, the rest of its map worked out for the plasma's commands; every
  // activity, its roles and inputs, as they were.
  assert.equal(device.name, 'LG TV');
  assert.deepEqual(device.keys!.find((one) => one.key === 'Info'), { key: 'Info', action: { device: 'LG TV', command: 'Netflix' } });
  assert.deepEqual(recipe.resetKeys(replaced, { device: lg }).effects.map((one) => one.place), [{ kind: 'key', owner: { device: lg }, key: 'Info', press: 'short' }]);
  assert.deepEqual(replaced.activities, document.activities);
  // Itself: the plasma's, noting the entry.
  assert.equal(device.device, 'Panasonic/TX-P42GT30E');
  assert.deepEqual(device.copiedFrom, { entry: plasma.id, version: plasma.version });
  assert.equal(library.compare(replaced, lg, plasma).outcome, 'equal');
  // The protocol definitions follow: the LG TV's stays, since the KPN, the Kodi player and the switch write theirs in it.
  assert.deepEqual((replaced.protocols ?? []).map((one) => one['name']), (document.protocols ?? []).map((one) => one['name']));
  // The other way round the plasma's own goes, since no other device names it.
  const reference = oneTest();
  const lgEntry = library.putOnShelf(reference, lg).entry;
  const plasmaGone = library.replace(reference, idOf(reference, 'Plasma'), lgEntry).document;

  assert.deepEqual(
    (plasmaGone.protocols ?? []).map((one) => one['name']),
    ['Sharp 15 Bit 2', 'Sharp 48 Bit 2', 'Sony 12 Bit', 'Sony 15 Bit', 'Sony 20 Bit', 'Toshiba 32 Bit'],
  );
  // What it cannot serve stays, for the check to list until the person chooses again.
  assert.deepEqual(recipe.check(replaced).filter((one) => one.severity === 'error'), expected);

});

// ---------------------------------------------------------------------------------------------------
// From a catalogue
// ---------------------------------------------------------------------------------------------------

/**
 * A device as a catalogue source fetches it, out of one the reference carries: the archive's record and codeset as
 * the reference keeps them, under the archive's name and a release.
 */
function fetchedFrom(document: Recipe, name: string, release: string): CarriedDevice {

  const device = document.devices.find((one) => one.name === name)!;
  const protocols = library.putOnShelf(document, device.id!).entry.protocols;

  return {
    source: 'archive',
    entry: device.device,
    definition: { record: device.definition!.record, commands: device.definition!.commands },
    protocols,
    release,
  };

}

test('a catalogue device becomes an entry noting its device and release, every code stated by the archive and unverified', () => {

  const carried = fetchedFrom(oneTest(), 'Denon', '20261110');
  const entry = library.fromCatalogue(carried);

  assert.deepEqual(library.check(entry), []);
  assert.deepEqual([entry.name, entry.manufacturer, entry.model], ['AVR-X4800H', 'Denon', 'AVR-X4800H']);
  assert.equal(entry.device.device, 'Denon/AVR-X4800H');
  assert.deepEqual([entry.device.definition.source, entry.device.definition.release], ['archive', '20261110']);
  assert.deepEqual(entry.protocols.map((one) => one['name']), ['Sharp 15 Bit 2', 'Sharp 48 Bit 2']);

  const origins = library.codeOrigins(entry);

  assert.equal(origins.length, 118);
  assert.ok(origins.every((one) => one.origin === 'archive' && one.stated));

  // Copied onto a document, it is the same device a document gets from addDevice, with its release kept.
  const copied = library.copyOnto(recipe.create(ONE), entry, { name: 'Receiver' });
  const added = recipe.addDevice(recipe.create(ONE), { name: 'Receiver', device: carried }).document;

  assert.deepEqual(deviceOf(copied.document, copied.device).definition, added.devices[0]!.definition);
  assert.equal(library.compare(added, added.devices[0]!.id!, entry).outcome, 'equal');

  // A learned code over it is no statement of Logitech's.
  const taught = recipe.setDeviceCommand(copied.document, copied.device, 'Ambilight', { code: LEARNED }).document;
  const mixed = library.putOnShelf(taught, copied.device, { entry }).entry;

  assert.deepEqual(library.codeOrigins(mixed).find((one) => one.command === 'Ambilight'), { command: 'Ambilight', origin: 'learned', stated: false });
  assert.throws(() => library.fromCatalogue({ ...carried, source: '' }), RecipeError);

});

test('an entry asks its source whether it holds a different device now, and taking it keeps a learned code on top', async () => {

  const reference = oneTest();
  const first = fetchedFrom(reference, 'LG TV', '20261110');
  const entry = library.fromCatalogue(first, { name: 'LG TV' });

  // Taught a code for its Mute, over the archive's, and one for a command the archive has not.
  const copied = library.copyOnto(recipe.create(ONE), entry);
  let taught = recipe.setDeviceCommand(copied.document, copied.device, 'Ambilight', { code: LEARNED }).document;

  taught = recipe.setDeviceCommand(taught, copied.device, 'Mute', { code: LEARNED }).document;

  const put = library.putOnShelf(taught, copied.device, { entry });
  const mine = put.entry;

  // The archive's later release: one code changed and one command added.
  const keycodeOf = (name: string): string => first.definition.commands.find((one) => one.name === name)!.keycode;
  const commands = [
    ...first.definition.commands.map((one) => (one.name === 'Info' ? { name: 'Info', keycode: keycodeOf('Exit') } : one)),
    { name: 'Ambilight', keycode: keycodeOf('Home') },
  ];
  const later: CarriedDevice = {
    ...first,
    definition: { ...first.definition, commands },
    release: '20261201',
  };
  const archive = (served: CarriedDevice): DeviceSource => ({
    name: 'archive',
    find: async () => [],
    fetch: async (found) => {
      assert.equal(found.entry, 'LG/OLED65G26LA');
      return served;
    },
  });

  // The same release asked again: the same device.
  assert.deepEqual((await library.atSource(mine, [archive(first)])).outcome, 'same');

  // Another release with another device: what taking it changes, named by command.
  const asked = await library.atSource(mine, [archive(later)]);

  assert.equal(asked.outcome, 'different');
  assert.equal(asked.release, '20261201');
  assert.deepEqual(asked.differences, [{ part: 'release' }, { part: 'command', command: 'Info', change: 'code' }]);

  const taken = library.takeFromSource(mine, asked.carried!);

  assert.equal(taken.id, entry.id);
  assert.notEqual(taken.version, mine.version);
  assert.deepEqual(library.check(taken), []);
  assert.equal(taken.device.definition.release, '20261201');
  // The learned codes stay on top: Mute's over the archive's, and Ambilight's over the one the archive now has.
  assert.deepEqual(taken.device.commands, mine.device.commands);
  assert.deepEqual(
    library.codeOrigins(taken).filter((one) => one.origin === 'learned').map((one) => one.command),
    ['Ambilight', 'Mute'],
  );

  // The document the taught device was put on the shelf from holds a copy of the earlier version, and is behind.
  assert.equal(library.compare(put.document, copied.device, taken).outcome, 'behind');

  // An entry kept on a configuration's own codes has no catalogue to ask, and another catalogue device is refused.
  const keptDocument = recipe.open({
    version: 2,
    model: ONE,
    devices: [{ name: 'Amplifier', ...mine.device, definition: { ...mine.device.definition, source: 'configuration' } }],
    activities: [],
    protocols: mine.protocols,
  });
  const keptEntry = library.putOnShelf(keptDocument, keptDocument.devices[0]!.id!).entry;

  assert.deepEqual(await library.atSource(keptEntry, []), { outcome: 'not-from-a-catalogue', differences: [] });
  assert.throws(() => library.takeFromSource(mine, { ...later, entry: 'LG/Other' }), RecipeError);

});

// ---------------------------------------------------------------------------------------------------
// The shelf as a source of a search
// ---------------------------------------------------------------------------------------------------

test('a search finds a shelf entry beside an archive one, and the shelf answers a query naming no manufacturer', async () => {

  const reference = oneTest();
  const lg = library.putOnShelf(reference, idOf(reference, 'LG TV'), { name: 'Living room TV' }).entry;
  const variant = library.duplicate(lg, 'Bedroom TV');
  const plasma = library.putOnShelf(reference, idOf(reference, 'Plasma')).entry;
  const shelf = library.shelfSource([lg, variant, plasma]);

  // A stand in for the archive over the network before its model indexes are fetched, which does not search by the
  // model alone then: it says so for a query naming no manufacturer.
  const archive: DeviceSource = {
    name: 'archive',
    find: async (query) => {
      if (query.manufacturer === undefined) throw new Error('a search of the archive by the model alone is not built');
      return [{ source: 'archive', entry: 'LG/OLED65G26LA', manufacturer: 'LG', model: 'OLED65G26LA', type: 'Television', match: 1 }];
    },
    fetch: async () => { throw new Error('not fetched here'); },
  };

  const both = await findDevices([archive, shelf], { manufacturer: 'LG', model: 'OLED65G26LA' });

  assert.deepEqual(both.failed, []);
  // Equal fits are ordered by manufacturer, model, source and entry, so the shelf's two by their random ids.
  assert.deepEqual(both.found[0], { source: 'archive', entry: 'LG/OLED65G26LA', manufacturer: 'LG', model: 'OLED65G26LA', type: 'Television', match: 1 });
  // An application tells the shelf's results from the catalogue's by the name the shelf states, `SOURCE_NAME`, the
  // name the source itself carries.
  assert.equal(shelf.name, library.SOURCE_NAME);
  assert.deepEqual(both.found.slice(1).map((one) => [one.source, one.entry, one.name]).sort((a, b) => String(a[2]).localeCompare(String(b[2]))), [
    [library.SOURCE_NAME, variant.id, 'Bedroom TV'],
    [library.SOURCE_NAME, lg.id, 'Living room TV'],
  ]);
  assert.ok(both.found.every((one) => one.type === 'Television' && one.match === 1));

  // A typing error and the person's own name both find it; no manufacturer named, the archive says so and the shelf answers.
  const typed = await findDevices([archive, shelf], { model: 'Bedrom TV' });

  assert.deepEqual(typed.failed, [{ source: 'archive', message: 'a search of the archive by the model alone is not built' }]);
  assert.equal(typed.found[0]!.entry, variant.id);
  assert.deepEqual((await shelf.find({ manufacturer: 'Panasonic' })).map((one) => one.entry), [plasma.id]);
  assert.deepEqual(await shelf.find({}), []);
  assert.deepEqual(await shelf.find({ manufacturer: 'LG', type: 'StereoReceiver' }), []);

  // Fetched, it is the entry's definition as a catalogue device; an entry whose source was never recorded is copied whole.
  await assert.rejects(() => fetchDevice([shelf], both.found.find((one) => one.entry === lg.id)!), /says nowhere where it came from, so it is copied whole with library.copyOnto/);
  const sourced = library.fromCatalogue(fetchedFrom(reference, 'Plasma', '20261110'));
  const fetched = await fetchDevice([library.shelfSource([sourced])], { source: library.SOURCE_NAME, entry: sourced.id, manufacturer: '', model: '', match: 1 });

  assert.deepEqual([fetched.source, fetched.entry, fetched.release], ['archive', 'Panasonic/TX-P42GT30E', '20261110']);

});
