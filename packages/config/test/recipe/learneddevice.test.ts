/**
 * **A device the catalogue does not know, made of commands learned off its original remote**, R11: what
 * `recipe.learnedDevice` makes of a person's description and its learned codes, what `recipe.addDevice` puts in the
 * document, what the toolkit's answers say of it, what our record carries of it and what a person's device library
 * does with it. The builds per model and the takeover are `test/families/learned-device.test.ts`.
 *
 * **What it follows.** Logitech's client, MyHarmony, read for this in the lab's
 * `work/takeover-650/learned-device-in-myharmony.md`, each fact with its file and function there: a device its search
 * does not find is described by its maker, model and kind, Logitech's numeric device type; how the original remote
 * switches it, one button for both ways, two buttons, or not at all; and, for a kind it asks inputs of, how they are
 * changed. It then has the person teach first, and not skip, the commands those answers call for, by names of its own:
 * `Power Toggle`, or `Power On` and `Power Off`, which the toolkit spells as the catalogue spells the same three,
 * `PowerToggle`, `PowerOn` and `PowerOff`; `Input` and an input's name for each input reached by its own button,
 * `InputNext` for inputs stepped through. The power feature names those commands and the power on delay is 3500
 * milliseconds. Stated by Logitech, in their client; nothing of it is measured on a remote, and the tests below hold the
 * toolkit to what the client states, not the client to the remote.
 *
 * **What is claimed**:
 *
 * 1. **The definition**: its source `learned` on the definition and as the device's, no command of a codeset, a record
 *    of the maker, model and kind given, power and inputs naming the client's commands, the client's power on delay and
 *    every other delay 0, read back by the catalogue's own reader. Each way of switching and of changing inputs.
 * 2. **The order the client asks in**, `commandsToTeach`: the power commands, then the inputs' commands.
 * 3. **Added to a document**, every command is the document's own with its learned code; the device is `learned/0`,
 *    a second `learned/1` with its codeset numbered alike, even where the two state the same maker, model and power;
 *    the toolkit's summary names the person's maker and model and says the device is learned, and its commands are
 *    listed as learned. **The control**: a catalogue device of the same document is not learned.
 * 4. **What is refused, each naming what is wrong**: inputs for a kind the client asks none of, a command the client
 *    asks for first left out, a code whose source is not `learned` or that states none, a code not held as pulses, no
 *    command, a kind that is not a whole number from 1. **The control** for the first: the same inputs on a television
 *    are taken.
 * 5. **Our record** states a learned device's kind beside its maker and model, `recordContentOf`, and its reader takes
 *    it; **the control**: a catalogue device's entry states none, and a kind that is not a whole number is refused.
 * 6. **A person's device library** keeps a learned device's maker and model on its entry, says there is no source to
 *    fetch it from again, and gives the same version to the device whatever place name it was carried under in the two
 *    documents, since `learned/<n>` says nothing about the device; copied onto a document holding another learned
 *    device, it is a learned device again under the next free place name.
 *
 * **What is not claimed**: that a remote sends any of it, which a run on a unit shows; and what further commands
 * Logitech's service suggested per kind of device, which the one reply the lab holds does not say.
 *
 * **Which architectures**: none; the toolkit and the record are the same for every model.
 *
 * Sources checked before the work: Logitech's client as above; `reference/logitech/` and its data model, which hold a
 * command's learned flag and a device's characterization; the archive sample, for which input type numbers its records
 * pair with each shape of inputs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  CODE_FROM_A_CONFIGURATION,
  library,
  recipe,
  RecipeError,
  type Recipe,
} from '../../src/node.ts';
import { deviceDriving } from '../../src/catalogue/driving.ts';
import { encodeOurRecord } from '../../src/container/ourrecord.ts';
import { recordContentOf } from '../../src/recipe/record.ts';

const REFERENCES = new URL('../references/', import.meta.url);

/** The Harmony One's reference document, opened, so every device has its id: seven devices of the fifteen it holds. */
const oneTest = (): Recipe => recipe.open(JSON.parse(readFileSync(new URL('one-test.json', REFERENCES), 'utf8')));

/** A code learned off a device's own remote, one of the eight the device below holds: a header and four cells. */
function learnedCode(k: number) {

  return recipe.codeOfCapture({
    carrierHz: 36700,
    durations: [9000, 4500, 560, 560 + 40 * k, 560, 1690, 560],
    cutInAFlash: false,
  });

}

/** A television switched by one button with two inputs each reached by a button of their own, as the client asks it. */
function television(changes: Partial<recipe.LearnedDevice> = {}): recipe.LearnedDevice {

  return {
    name: 'Old TV',
    manufacturer: 'Acme',
    model: 'X1',
    type: 1,
    power: 'toggle',
    inputs: { way: 'discrete', names: ['HDMI1', 'HDMI2'] },
    commands: {
      'PowerToggle': learnedCode(0),
      InputHDMI1: learnedCode(1),
      InputHDMI2: learnedCode(2),
      Mute: learnedCode(3),
    },
    ...changes,
  };

}

/** `television` with `changes`, stating no inputs. */
function withoutInputs(changes: Partial<recipe.LearnedDevice> = {}): recipe.LearnedDevice {

  const { inputs: _inputs, ...device } = television(changes);

  return device;

}

/** The document with `device` added last, and its id. */
function added(document: Recipe, device: recipe.LearnedDevice): { document: Recipe; id: string } {

  const change = recipe.addDevice(document, recipe.learnedDevice(device));

  assert.deepEqual(change.effects, []);

  return { document: change.document, id: change.document.devices.at(-1)!.id! };

}

test('a learned television\'s definition: source learned, the maker, model and kind given, power and inputs naming the client\'s commands as the catalogue spells them, 3500 ms after power on and no other delay', () => {

  const made = recipe.learnedDevice(television());
  const record = made.device.definition.record;

  assert.equal(made.name, 'Old TV');
  assert.equal(made.device.source, 'learned');
  assert.equal(made.device.definition.source, 'learned');
  assert.equal(made.device.entry, 'learned/0');
  assert.deepEqual(made.device.definition.commands, []);
  assert.deepEqual(made.device.protocols, []);
  assert.equal(record['manufacturer'], 'Acme');
  assert.equal(record['model'], 'X1');
  assert.equal(record['deviceType'], 1);
  assert.equal(record['codeset'], 'learned 0');
  assert.deepEqual(record['power'], { type: 'toggle', toggle: ['PowerToggle'] });
  assert.deepEqual(record['inputs'], {
    type: 1,
    list: [
      { name: 'HDMI1', commands: ['InputHDMI1'] },
      { name: 'HDMI2', commands: ['InputHDMI2'] },
    ],
  });

  // Read by the catalogue's own reader, as a build reads it.
  const driving = deviceDriving(record);

  assert.equal(driving.timing.powerOnDelay, recipe.LEARNED_POWER_ON_DELAY_MS);
  assert.equal(recipe.LEARNED_POWER_ON_DELAY_MS, 3500);
  assert.equal(driving.timing.interDeviceDelay, 0);
  assert.equal(driving.timing.interKeyDelay, 0);
  assert.equal(driving.timing.inputDelay, 0);
  assert.equal(driving.timing.pressMinRepeats, 1);

  // Every command is the document's own, each its learned code.
  assert.deepEqual(Object.keys(made.commands ?? {}), ['PowerToggle', 'InputHDMI1', 'InputHDMI2', 'Mute']);
  assert.ok(Object.values(made.commands ?? {}).every((code) => 'learned' in code && code.source === 'learned'));

});

test('the other ways the client offers: two power buttons, no power, and inputs stepped through by InputNext', () => {

  const discrete = recipe.learnedDevice(television({
    power: 'discrete',
    commands: {
      'PowerOn': learnedCode(0),
      'PowerOff': learnedCode(1),
      InputHDMI1: learnedCode(2),
      InputHDMI2: learnedCode(3),
    },
  }));

  assert.deepEqual(discrete.device.definition.record['power'], { type: 'discrete', on: ['PowerOn'], off: ['PowerOff'] });

  const stepped = recipe.learnedDevice(television({
    power: 'none',
    inputs: { way: 'stepped', names: ['TV', 'AV', 'HDMI'] },
    commands: { InputNext: learnedCode(0) },
  }));

  assert.deepEqual(stepped.device.definition.record['power'], { type: 'none' });
  assert.deepEqual(stepped.device.definition.record['inputs'], {
    type: 2,
    list: [{ name: 'TV' }, { name: 'AV' }, { name: 'HDMI' }],
    next: ['InputNext'],
  });

  // A DVD player, a kind the client asks no inputs of, given none, takes none.
  const player = recipe.learnedDevice(withoutInputs({ type: 4 }));

  assert.equal(player.device.definition.record['inputs'], undefined);

});

test('the commands the client asks for first, in its order: the power commands, then the inputs\' commands', () => {

  assert.deepEqual(recipe.commandsToTeach('toggle'), ['PowerToggle']);
  assert.deepEqual(recipe.commandsToTeach('discrete'), ['PowerOn', 'PowerOff']);
  assert.deepEqual(recipe.commandsToTeach('none'), []);
  assert.deepEqual(recipe.commandsToTeach('discrete', { way: 'discrete', names: ['HDMI1', 'AV'] }), ['PowerOn', 'PowerOff', 'InputHDMI1', 'InputAV']);
  assert.deepEqual(recipe.commandsToTeach('toggle', { way: 'stepped', names: ['HDMI1', 'AV'] }), ['PowerToggle', 'InputNext']);

});

test('added to a document, a learned device is learned/0 with every command its own and learned; a second is learned/1; a catalogue device is not learned', () => {

  const first = added(oneTest(), television());
  const second = added(first.document, television({ name: 'Bedroom TV' }));
  const document = second.document;
  const one = document.devices.find((device) => device.id === first.id)!;
  const two = document.devices.find((device) => device.id === second.id)!;

  assert.equal(one.device, 'learned/0');
  assert.equal(one.definition?.record['codeset'], 'learned 0');
  // The same maker, model and power: still a place name and a codeset of its own, since each sends its own codes.
  assert.equal(two.device, 'learned/1');
  assert.equal(two.definition?.record['codeset'], 'learned 1');
  assert.deepEqual(Object.keys(one.commands ?? {}), ['PowerToggle', 'InputHDMI1', 'InputHDMI2', 'Mute']);
  assert.deepEqual(one.commands?.['Mute']?.code, learnedCode(3));

  const summary = recipe.devices(document);
  const tv = summary.find((device) => device.id === first.id)!;

  assert.deepEqual(tv, {
    id: first.id,
    name: 'Old TV',
    entry: 'learned/0',
    manufacturer: 'Acme',
    model: 'X1',
    learned: true,
    source: 'learned',
  });

  const commands = recipe.commands(document, first.id);

  assert.deepEqual(commands.map((command) => command.name), ['PowerToggle', 'InputHDMI1', 'InputHDMI2', 'Mute']);
  assert.ok(commands.every((command) => command.learned && command.changed && !command.removed));

  // The control: the LG TV of the reference is a catalogue device and holds no learned code.
  const lg = summary.find((device) => device.name === 'LG TV')!;

  assert.equal(lg.learned, false);
  assert.equal(lg.manufacturer, 'LG');
  assert.equal(recipe.check(document).filter((problem) => problem.severity === 'error').length, 0);

});

test('what is refused, each naming what is wrong; the control, the same inputs on a television, is taken', () => {

  const refused = (device: recipe.LearnedDevice, words: RegExp) => assert.throws(() => recipe.learnedDevice(device), (error: unknown) => error instanceof RecipeError && words.test(error.message));

  // A game console, type 9, is a kind the client asks no inputs of.
  refused(television({ type: 9 }), /asks no inputs of a device of type 9/);
  assert.equal(recipe.learnedDevice(television({ type: 1 })).device.definition.record['deviceType'], 1);

  // Every command the client asks for first.
  const { 'PowerToggle': _left, ...rest } = television().commands;

  refused(television({ commands: rest }), /is taught PowerToggle first, and no code is given for it/);

  // A code learned off hardware, and nothing else, with its source stated: none is guessed.
  refused(television({ commands: { ...television().commands, Mute: { ...learnedCode(3), source: CODE_FROM_A_CONFIGURATION } } }), /Mute's code states the source configuration/);
  refused(television({ commands: { ...television().commands, Mute: { learned: [9000, 4500, 560], periodNs: 26315 } } }), /Mute's code states the source nothing/);
  refused(television({ commands: { ...television().commands, Mute: { keycode: 'NEC1 4 5' } as never } }), /Mute's code is not one held as pulses/);
  refused(withoutInputs({ power: 'none', commands: {} }), /has no command/);
  refused(television({ type: 0 }), /is not one of Logitech's device types/);
  refused(television({ model: ' ' }), /model is empty/);
  refused(television({ inputs: { way: 'discrete', names: ['HDMI1', 'HDMI1'] } }), /names its input HDMI1 twice/);

});

test('our record states a learned device\'s kind beside its maker and model; a catalogue device\'s entry states none, and a kind that is not a whole number is refused', () => {

  const { document } = added(oneTest(), television());
  const content = recordContentOf(document, document);
  const tv = content.devices.find((device) => device.name === 'Old TV');

  assert.deepEqual(tv, {
    name: 'Old TV',
    catalogue: {
      entry: 'learned/0',
      source: 'learned',
      manufacturer: 'Acme',
      model: 'X1',
      type: 1,
    },
  });

  // Written and read back by the record's own reader, which encoding runs.
  assert.ok(encodeOurRecord(content).length > 0);

  // The control: the LG TV's entry states no kind.
  const lg = content.devices.find((device) => device.name === 'LG TV');

  assert.equal(lg?.catalogue?.type, undefined);

  const broken = {
    ...content,
    devices: content.devices.map((device) => (device.name === 'Old TV' ? { ...device, catalogue: { ...device.catalogue!, type: 1.5 } } : device)),
  };

  assert.throws(() => encodeOurRecord(broken), /Old TV|catalogue type is not a device type/);

});

test('a person\'s library keeps a learned device\'s maker and model, has no source to fetch it again from, and versions it alike under either place name, and copies it back as learned', async () => {

  const first = added(oneTest(), television());
  const shelved = library.putOnShelf(first.document, first.id).entry;

  assert.deepEqual(library.check(shelved), []);
  assert.equal(shelved.manufacturer, 'Acme');
  assert.equal(shelved.model, 'X1');
  assert.equal((await library.atSource(shelved, [])).outcome, 'not-from-a-catalogue');

  // The same device carried as learned/1, behind another learned device: the same content, the same version.
  const before = added(oneTest(), television({ name: 'Bedroom TV', model: 'Y2' }));
  const second = added(before.document, television());

  assert.equal(second.document.devices.at(-1)!.device, 'learned/1');
  assert.equal(library.putOnShelf(second.document, second.id).entry.version, shelved.version);

  // The control: copied back onto a document it is a learned device again, under the next free place name.
  const copied = library.copyOnto(before.document, shelved, { name: 'Copy' });
  const copy = copied.document.devices.find((device) => device.id === copied.device)!;

  assert.equal(copy.device, 'learned/1');
  assert.equal(copy.definition?.source, 'learned');
  assert.equal(recipe.devices(copied.document).find((device) => device.id === copied.device)?.learned, true);

});
