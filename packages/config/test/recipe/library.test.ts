/**
 * **A person's device library, a shelf of copies**, decision 58 and R96: the namespace `library` on the main entry.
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
 * * **The note changes no built byte**: the reference built with our record left out gives the same bytes with a
 *   note on every device as without, so a document that never met the library builds as before. With our record the
 *   checksum of the whole document differs, as for any change to the document, decision 52. Slow tier.
 * * **The check's refusals**, each in plain words: a member an entry has not, a member of the document's own on the
 *   entry's device, no definition, a version that is not the fingerprint, a keycode naming no protocol the entry
 *   carries, a name that is not a text, and a device the document's reader refuses; a valid entry checks clean, and
 *   `open` refuses an invalid one naming its first problem.
 * * **A device kept on a configuration's own codes** is named by its place in that configuration: copied onto a
 *   document that already holds another device of that place name, it is given the next free one and still compares
 *   equal to its entry. A device of the catalogue clashing so is refused, since a document carries one definition per
 *   catalogue device.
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
  library,
  recipe,
  RecipeError,
  type Recipe,
} from '../../src/node.ts';

const REFERENCES = new URL('../references/', import.meta.url);
const BUILT_AT = '2026-11-28T09:00:00';
const ONE = { name: 'Harmony One', skin: 54 };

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

test('a document builds the same bytes with a note on every device as without one, our record left out', slow(), () => {

  const plain = oneTest();
  let noted = plain;

  for (const device of plain.devices) noted = library.putOnShelf(noted, device.id!).document;

  assert.ok(noted.devices.every((one) => one.copiedFrom !== undefined));

  const without = buildFromRecipe(plain, { builtAt: BUILT_AT, record: false });
  const withNote = buildFromRecipe(noted, { builtAt: BUILT_AT, record: false });

  assert.equal(without.kind, 'configuration');
  assert.equal(withNote.kind, 'configuration');
  assert.deepEqual(withNote.kind === 'configuration' && withNote.bytes, without.kind === 'configuration' && without.bytes);

  // With our record the checksum is of the whole document, so a note changes it as any change to the document does.
  const recorded = [buildFromRecipe(plain, { builtAt: BUILT_AT }), buildFromRecipe(noted, { builtAt: BUILT_AT })];
  const checksums = recorded.map((one) => (one.kind === 'configuration' ? one.record?.checksum : undefined));

  assert.notEqual(checksums[0], checksums[1]);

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
    'device: an entry\'s device has no member keys: it is the document\'s, or no member of a device',
  ]);

  const { definition: _definition, ...bare } = entry.device;

  assert.deepEqual(problems({ ...entry, device: bare }), [
    'device: the entry\'s device carries no definition, and an entry is a whole definition',
  ]);
  assert.deepEqual(problems({ ...entry, version: '0'.repeat(64) }), [
    'version: the version is not the fingerprint of the entry\'s content, so the content changed without a new version',
  ]);
  assert.deepEqual(problems({ ...entry, protocols: [] }), entry.device.definition.commands.map((one) => (
    `command ${one.name}: its code ${one.keycode} names no protocol definition the entry carries`
  )));
  assert.deepEqual(problems({ ...entry, device: { ...entry.device, timing: { interKeyDelay: -1 } } }).length, 1);

  assert.throws(() => library.open({ ...entry, colour: 'red' }), (error: unknown) => error instanceof RecipeError
    && error.message === 'the entry\'s colour: an entry has no member colour');
  assert.deepEqual(library.open(JSON.parse(JSON.stringify(entry))), entry);

});

// ---------------------------------------------------------------------------------------------------
// Placing an entry in a document
// ---------------------------------------------------------------------------------------------------

test('a device kept on a configuration\'s codes is given a free place name in a document, a catalogue device clashing is refused', () => {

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

  // A catalogue device whose definition differs from the one the document carries is refused.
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

  assert.throws(() => library.copyOnto(other.document, variantEntry), (error: unknown) => error instanceof recipe.ChangeRefused
    && error.message === `${lgEntry.name} is ${lgEntry.device.device} in the catalogue with another definition, and a document carries one definition per catalogue device`);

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
  // Its place: the same id, name and own key; every activity, its roles and inputs, as they were.
  assert.equal(device.name, 'LG TV');
  assert.deepEqual(device.keys, deviceOf(document, lg).keys);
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
