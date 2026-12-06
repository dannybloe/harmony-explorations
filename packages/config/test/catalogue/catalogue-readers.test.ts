/**
 * The four parsers of Logitech's device catalogue, each on a record handed to it directly: `manufacturersOfIndex`,
 * `modelsOfIndex`, `deviceOfRecord` and `commandsOfCodeset`.
 *
 * **What an application does with them.** A person picks a device by its manufacturer and model, and the device's
 * commands come from the code table it names. In Node the readers of `@freeharmony-sdk/config/node` open the files
 * and hand each to its parser here; in a renderer, where there is no disk, an application fetches a record from
 * wherever it keeps the catalogue and calls the parser itself, which is why the four are on the main entry and
 * take what a JSON parse gives. Until this file each was run only through its Node reader, on the lab's sample
 * of the archive: what a parser does with a record was never stated apart from which file the reader opened, and
 * none of it ran without the lab.
 *
 * **What is claimed**, on records written here in the archive's own field names, with made up contents:
 *
 * * each parser gives every row, in the order given, under the names an application reads, and nothing else of
 *   the row: a field the archive adds is not carried along;
 * * a model the archive states no name for is `null`, whether its row says `null` or leaves the field out;
 * * a device with no codes has **no** `codeset` member, whether its record says `null` or leaves the field out,
 *   so `'codeset' in device` and `device.codeset === undefined` both say so, and a device with codes has it;
 * * a codeset's rendered waveform, most of the file's size, is left out unless asked for, and is not invented
 *   for a command that has none; a codeset with no command list is no commands.
 *
 * **What is not claimed, on purpose.** What the four do with a record that is not the archive's shape: a reply
 * that is `null`, an error object where a list was expected, a row that is no object, a field of another type.
 * None of them checks what it is handed, so today such a record either throws a bare `TypeError` out of the
 * parser or comes back with members missing or of the wrong type under a type that says otherwise. Asserting
 * that would state it as intended; a refusal of a malformed record gets its test when it is built.
 *
 * No lab and no archive: the records are this file's own. Scope: the parsers, which know no remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  commandsOfCodeset,
  deviceOfRecord,
  manufacturersOfIndex,
  modelsOfIndex,
} from '../../src/index.ts';

/** A record with one field left out, as a file that does not state it. */
function leavingOut(record: Readonly<Record<string, unknown>>, field: string): Record<string, unknown> {

  const out = { ...record };

  delete out[field];

  return out;

}

test('manufacturersOfIndex gives each row as a name, a slug and a count of devices, in the index\'s order, and nothing else of the row', () => {

  // The index's fields are one letter each: `n` the display name, `s` the directory, `c` how many devices.
  const index = [
    { c: 2, n: 'Example & Co.', s: 'example-co' },
    { c: 0, n: '1 by one', s: '1-by-one' },
    { c: 3932, n: 'Sample', s: 'sample', added: 'a field the archive might add' },
  ];

  assert.deepEqual(manufacturersOfIndex(index), [
    { name: 'Example & Co.', slug: 'example-co', devices: 2 },
    { name: '1 by one', slug: '1-by-one', devices: 0 },
    { name: 'Sample', slug: 'sample', devices: 3932 },
  ]);

  // An index of no manufacturers is none, and the index handed in is left as it was.
  assert.deepEqual(manufacturersOfIndex([]), []);
  assert.deepEqual(Object.keys(index[2]!), ['c', 'n', 's', 'added']);

});

test('modelsOfIndex gives each row as a model, a file and Logitech\'s id, and a model with no name as null', () => {

  // `m` the model's name, `f` the file inside the manufacturer's folder, `id` Logitech's own device id.
  const index = [
    { f: 'tv-100.json', id: 1001, m: 'TV-100' },
    // Two models may collide on a name, so the file is not always the name.
    { f: 'tv-100-2.json', id: 1002, m: 'TV 100' },
    // The archive's three devices with no model name: stated as null, and named for their id.
    { f: '1003.json', id: 1003, m: null },
    // The same with the field left out, which a row with no name may as well be.
    { f: '1004.json', id: 1004 },
  ];

  assert.deepEqual(modelsOfIndex(index), [
    { model: 'TV-100', file: 'tv-100.json', globalDeviceId: 1001 },
    { model: 'TV 100', file: 'tv-100-2.json', globalDeviceId: 1002 },
    { model: null, file: '1003.json', globalDeviceId: 1003 },
    { model: null, file: '1004.json', globalDeviceId: 1004 },
  ]);
  assert.deepEqual(modelsOfIndex([]), []);

  // An empty name is a name, and is not turned into null: only an absent one is.
  assert.deepEqual(modelsOfIndex([{ f: 'empty.json', id: 1005, m: '' }]), [{ model: '', file: 'empty.json', globalDeviceId: 1005 }]);

});

test('deviceOfRecord gives a device with codes its codeset, and a device without codes no codeset member at all', () => {

  const record = {
    manufacturer: 'Example & Co.',
    model: 'TV-100',
    deviceType: 1,
    globalDeviceId: 1001,
    codeset: 'codesets/ab/abcdef.json',
    // What a device's file also carries and a caller of this parser is not handed.
    features: ['a field the archive adds'],
  };

  const withCodes = deviceOfRecord(record);

  assert.deepEqual(withCodes, {
    manufacturer: 'Example & Co.',
    model: 'TV-100',
    deviceType: 1,
    globalDeviceId: 1001,
    codeset: 'codesets/ab/abcdef.json',
  });
  assert.deepEqual(Object.keys(withCodes), ['manufacturer', 'model', 'deviceType', 'globalDeviceId', 'codeset']);

  // No codes: the archive writes the field as null, and a record may leave it out. Either way the device has no
  // such member, so a caller that asks `=== undefined`, `in` or `??` gets the same answer from each.
  for (const codeless of [{ ...record, codeset: null }, { ...record, codeset: undefined }, leavingOut(record, 'codeset')]) {
    const device = deviceOfRecord(codeless);

    assert.equal('codeset' in device, false);
    assert.equal(device.codeset, undefined);
    assert.deepEqual(Object.keys(device), ['manufacturer', 'model', 'deviceType', 'globalDeviceId']);
    assert.equal(device.globalDeviceId, 1001);
  }

  // A device with no model name is null there, stated as null or left out, as in its manufacturer's index.
  assert.equal(deviceOfRecord({ ...record, model: null }).model, null);
  assert.equal(deviceOfRecord(leavingOut(record, 'model')).model, null);

});

test('commandsOfCodeset gives each command\'s name and keycode in the file\'s order, and its waveform only when asked and only where the file has one', () => {

  const codeset = {
    // What a codeset's file states beside its commands.
    devices: 3,
    commands: [
      { name: 'VolumeUp', keycode: 'G:Example 32 Bit:(0x20DF40BF)(Repeat)():3', pronto: '0000 006D 0022 0002' },
      { name: '4', keycode: 'G:Example 32 Bit:(0x20DF28D7)(Repeat)():3', pronto: '0000 006D 0022 0003', added: true },
      // A command the archive rendered no waveform for.
      { name: 'Mute', keycode: 'G:Example 32 Bit:(0x20DF906F)(Repeat)():3' },
    ],
  };

  const plain = [
    { name: 'VolumeUp', keycode: 'G:Example 32 Bit:(0x20DF40BF)(Repeat)():3' },
    { name: '4', keycode: 'G:Example 32 Bit:(0x20DF28D7)(Repeat)():3' },
    { name: 'Mute', keycode: 'G:Example 32 Bit:(0x20DF906F)(Repeat)():3' },
  ];

  // Unasked, and asked not to: the name and the keycode alone, no member for a waveform.
  assert.deepEqual(commandsOfCodeset(codeset), plain);
  assert.deepEqual(commandsOfCodeset(codeset, {}), plain);
  assert.deepEqual(commandsOfCodeset(codeset, { pronto: false }), plain);
  assert.equal(commandsOfCodeset(codeset).filter((one) => 'pronto' in one).length, 0);

  // Asked: the waveform of the two commands that have one, and no member on the third.
  const rendered = commandsOfCodeset(codeset, { pronto: true });

  assert.deepEqual(rendered, [
    { ...plain[0], pronto: '0000 006D 0022 0002' },
    { ...plain[1], pronto: '0000 006D 0022 0003' },
    plain[2],
  ]);
  assert.deepEqual(rendered.map((one) => 'pronto' in one), [true, true, false]);

});

test('commandsOfCodeset gives no commands for a codeset whose file states none: an empty list, a null and no list at all', () => {

  for (const codeset of [{ commands: [] }, { commands: null }, {}, { devices: 3 }]) {
    assert.deepEqual(commandsOfCodeset(codeset), [], JSON.stringify(codeset));
    assert.deepEqual(commandsOfCodeset(codeset, { pronto: true }), [], JSON.stringify(codeset));
  }

});
