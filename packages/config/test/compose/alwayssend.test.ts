/**
 * **A device whose input is sent every time an activity puts it on one**, `RecipeDevice.alwaysSendInput`, built on
 * each release family by the remote's own means, `compose/alwayssend.ts`.
 *
 * **What is claimed, and why each is believed.**
 *
 * 1. **Which inputs can be sent so is judged on the device's driving**, on the test setups' own definitions: the
 *    Plasma's HDMI inputs set its `InputType`, whose values go out only on a change, and can be; its DVB inputs set
 *    `TVInput` by stepping, and the Sony home theatre steps through its inputs with one key, and neither can; the box's
 *    only input cannot; an input reached by holding a key cannot. Each refusal is a sentence a person reads.
 * 2. **The Harmony One and the 600, 650, 665 and 700 build every state an input sets to go out on every write**: read
 *    back off the configuration with the reader of a device's state machines, the Plasma's `InputType` transitions go
 *    from any value, `from -2`, where without the setting they go from a changed value, `from -3`, and nothing else of
 *    any device's state machines differs, at the same length. The setting stated false builds byte for byte what no
 *    setting builds, so a document that does not state it is built as before.
 * 3. **A stepping input is refused** by the check, at the device, in the words the build refuses it with.
 * 4. **The Harmony 300 and 350's Watch TV sends an input of a code of its own on every start already**, so the receiver
 *    with the setting builds byte for byte as without; the television, whose inputs set states, which that family sends
 *    nothing for, is not built.
 * 5. **The Harmony Touch is made to forget a state by forcing another of its values**: the television's `Screen`,
 *    stated as going out only on a change, gets a forcing action at the head of each input's actions, and the engine's
 *    model of the remote sends its HDMI 1 code again when the activity switched to puts it on the HDMI 1 it is on
 *    already, where without the setting it sends none.
 *
 * **Scope.** Built and read in configurations and documents from the references' test setups, each carrying its
 * definitions, so nothing outside the repository is read; no remote is involved, and nothing here was run on one.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';
import '../../src/support/resources.node.ts';
import { buildFromRecipe, ComposeError, parse, recipe, type Container, type Recipe } from '../../src/node.ts';
import { carriedCatalogue } from '../../src/catalogue/carried.ts';
import type { DeviceDriving, DeviceState } from '../../src/catalogue/driving.ts';
import { alwaysSendRefusal, drivingSendingInputsEveryTime, statesAnInputSets } from '../../src/compose/alwayssend.ts';
import { deviceStateMachines, FROM_ANY, FROM_CHANGED, type HeldVariable } from '../../src/compose/inputs.ts';
import { TIMING, TouchEngine } from '../../src/families/harmony-touch/engine.ts';
import { readConfiguration } from '../../src/families/harmony-touch/read.ts';
import { HARMONY_TOUCH_FAMILY } from '../../src/families/harmony-touch/family.ts';
import type { FeatureAction, SyncDocuments } from '../../src/families/harmony-touch/documents.ts';
import { NotBuiltError } from '../../src/support/contract.ts';
import { ChangeRefused } from '../../src/recipe/toolkit.ts';
import { referenceCutTo } from '../references/shared.ts';

const FOLDER = fileURLToPath(new URL('../references/', import.meta.url));
const INDEX = JSON.parse(readFileSync(join(FOLDER, 'references.json'), 'utf8')) as { name: string; builtAt?: string }[];
const ACCOUNT = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as never;

type Json = Record<string, any>;

/** A reference's document as JSON, to change before it is opened. */
const json = (name: string): Json => JSON.parse(readFileSync(join(FOLDER, `${name}.json`), 'utf8')) as Json;

/** When a reference was built, or the 650's moment for one with none recorded. */
const builtAtOf = (name: string): string => INDEX.find((one) => one.name === name)?.builtAt
  ?? INDEX.find((one) => one.name === 'h650-test')!.builtAt!;

/** `document` with `alwaysSendInput` stated on the device named, as an application states it, through the toolkit. */
function sending(document: Recipe, name: string, value: boolean): Recipe {

  const id = document.devices.find((one) => one.name === name)!.id!;

  return recipe.setDevice(document, id, { alwaysSendInput: value }).document;

}

/** A device's driving, its definition as the document carries it. */
function drivingOf(document: Recipe, name: string): DeviceDriving {

  const device = document.devices.find((one) => one.name === name)!;
  const at = device.device.indexOf('/');

  return carriedCatalogue(document)!.driving(device.device.slice(0, at), device.device.slice(at + 1));

}

/** A configuration's bytes built from a document, our record left out, since it carries the document whole. */
function bytesOf(document: Recipe, builtAt: string): Uint8Array {

  const built = buildFromRecipe(document, { builtAt, record: false });
  assert.equal(built.kind, 'configuration');

  return (built as { bytes: Uint8Array }).bytes;

}

/** Every device's state machines but its power, by the label the configuration gives the device. */
function machinesOf(c: Container, document: Recipe): Map<string, HeldVariable[]> {
  return new Map(document.devices.map((one) => [one.name, deviceStateMachines(c, one.name.replaceAll(' ', '_'))]));
}

test('which inputs can be sent every time is judged on the driving: a state set on a change can, stepping, holding a key and an only input cannot', () => {

  const document = recipe.open(json('h650-test'));
  const plasma = drivingOf(document, 'Plasma');

  assert.equal(alwaysSendRefusal(plasma, 'HDMI 1'), undefined);
  assert.deepEqual(statesAnInputSets(plasma, 'HDMI 1'), [{ state: 'InputType', value: 'HDMI1' }]);
  assert.deepEqual(statesAnInputSets(plasma, 'DVB-S'), [{ state: 'InputType', value: 'TV' }, { state: 'TVInput', value: 'DVBS' }]);
  assert.match(alwaysSendRefusal(plasma, 'DVB-S')!, /^sets the device's TVInput by stepping through it/);
  assert.match(alwaysSendRefusal(drivingOf(document, 'Sony HT'), 'Audio 2')!, /^is reached by stepping through the device's inputs with one key/);
  assert.match(alwaysSendRefusal(drivingOf(document, 'KPN'), 'Tuner')!, /^is the device's only input/);
  assert.equal(alwaysSendRefusal(drivingOf(document, 'Denon'), 'CBL/SAT'), undefined);
  assert.equal(alwaysSendRefusal(drivingOf(document, 'LG TV'), 'HDMI 1'), undefined);
  // An input the device does not list is the check's to name as unknown, and not this judgement's.
  assert.equal(alwaysSendRefusal(plasma, 'Scart'), undefined);

  // An input reached by holding a key, made of the receiver's by holding its code half a second.
  const denon = drivingOf(document, 'Denon');
  const held: DeviceDriving = {
    ...denon,
    inputs: {
      ...denon.inputs!,
      list: denon.inputs!.list!.map((one) => (one.name === 'CBL/SAT'
        ? { ...one, commands: [{ kind: 'send' as const, command: 'InputCbl/Sat', holdMs: 500 }] }
        : one)),
    },
  };
  assert.match(alwaysSendRefusal(held, 'CBL/SAT')!, /^is reached by holding a key/);

  // A state of one value sent on a change: a family that forgets a state by another value cannot, one that sends on
  // every write can.
  const inputType = plasma.states!.get('InputType')!;
  const single: DeviceDriving = {
    ...plasma,
    states: new Map([...plasma.states!, ['InputType', { ...inputType, values: inputType.values.filter((one) => one.name === 'HDMI1') }]]),
  };
  assert.equal(alwaysSendRefusal(single, 'HDMI 1'), undefined);
  assert.match(alwaysSendRefusal(single, 'HDMI 1', { byAnotherValue: true })!, /a state of one value the remote sends only on a change/);

});

test('a driving sent every time has every way of a state an input sets sent on every write, and nothing else changed', () => {

  const document = recipe.open(json('h650-test'));
  const plasma = drivingOf(document, 'Plasma');
  const every = drivingSendingInputsEveryTime(plasma);
  const ways = (driving: DeviceDriving, name: string): number[] => driving.states!.get(name)!.values
    .flatMap((one) => (one.select ?? []).map((way) => way.setType));

  assert.deepEqual(ways(plasma, 'InputType'), [2, 2, 2, 2, 2, 2, 2, 2, 2]);
  assert.deepEqual(ways(every, 'InputType'), [1, 1, 1, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(every.states!.get('TVInput'), plasma.states!.get('TVInput'));
  assert.deepEqual({ ...every, states: undefined }, { ...plasma, states: undefined });
  // A device whose states go out on every write already, and one with none, come back as they were.
  const lg = drivingOf(document, 'LG TV');
  assert.deepEqual(drivingSendingInputsEveryTime(lg), lg);
  const denon = drivingOf(document, 'Denon');
  assert.equal(drivingSendingInputsEveryTime(denon), denon);

});

test('the toolkit states the setting while true and leaves nothing behind when it is given back', () => {

  const document = recipe.open(json('h650-test'));
  const on = sending(document, 'Plasma', true);

  assert.equal(on.devices.find((one) => one.name === 'Plasma')!.alwaysSendInput, true);
  assert.deepEqual(sending(on, 'Plasma', false), document);
  const id = document.devices.find((one) => one.name === 'Plasma')!.id!;
  assert.throws(() => recipe.setDevice(document, id, { alwaysSendInput: 'yes' as never }), ChangeRefused);

});

/** The references of the compiled families whose build reads the setting through the state machines. */
const COMPILED = ['h650-test', 'h600-five', 'h665-test', 'h700-test-bright', 'one-test'] as const;

/** Those of them whose setup is built cut to one activity, the Harmony 600, 650, 665 and 700's. */
const CUT: readonly string[] = ['h650-test', 'h600-five', 'h665-test', 'h700-test-bright'];

for (const name of COMPILED) {

  const what = CUT.includes(name) ? `the ${name} reference cut to Plasma kijken` : `the ${name} reference`;

  test(`${what} built with the Plasma's input sent every time has its InputType sent on every write, and nothing else of any state machine changed`, slow(), () => {

    // The setup of a Harmony 600, 650, 665 or 700 is cut to the one activity that puts the plasma on an input its
    // codes reach, Plasma kijken, and the two devices it uses: the claim is about the plasma's state machine beside
    // another device's, which that holds as the whole setup does, in three builds of a few seconds each.
    const document = recipe.open(CUT.includes(name) ? referenceCutTo(json(name) as Recipe, ['Plasma kijken']) : json(name));
    const builtAt = builtAtOf(name);
    const without = bytesOf(document, builtAt);

    // Stated false is what no statement is: the same bytes.
    assert.deepEqual(bytesOf(sending(document, 'Plasma', false), builtAt), without);

    const withIt = bytesOf(sending(document, 'Plasma', true), builtAt);
    assert.equal(withIt.length, without.length);

    const before = machinesOf(parse(without), document);
    const after = machinesOf(parse(withIt), document);
    const inputType = (machines: HeldVariable[]): HeldVariable => machines.find((one) => one.property === 'InputType')!;

    assert.deepEqual(inputType(before.get('Plasma')!).transitions.map((one) => one.from), Array(9).fill(FROM_CHANGED));
    assert.deepEqual(inputType(after.get('Plasma')!).transitions.map((one) => one.from), Array(9).fill(FROM_ANY));
    // Each transition as it was but for where it goes from: the same value, the same codes.
    assert.deepEqual(
      inputType(after.get('Plasma')!).transitions.map((one) => ({ ...one, from: FROM_CHANGED })),
      inputType(before.get('Plasma')!).transitions,
    );
    for (const [device, machines] of before) {
      const others = (all: HeldVariable[]) => all.filter((one) => device !== 'Plasma' || one.property !== 'InputType');
      assert.deepEqual(others(after.get(device)!), others(machines), `${name}: ${device}`);
    }

  });

}

test('a device stepping through its inputs, or an input set by stepping, cannot be sent every time: the check lists it at the device and the build refuses it in the same words', slow(), () => {

  const base = json('h650-test');
  // Film kijken puts the Plasma on DVB-S, which steps through its TVInput.
  base.activities.find((one: Json) => one.name === 'Film kijken').devices.find((one: Json) => one.device === 'Plasma').input = 'DVB-S';
  const document = sending(sending(recipe.open(base), 'Sony HT', true), 'Plasma', true);
  const place = (name: string) => ({ kind: 'device', device: document.devices.find((one) => one.name === name)!.id! });

  const listed = recipe.check(document).filter((one) => one.message.includes('cannot be sent every time'));
  // In the document's order of devices, the Plasma before the home theatre.
  assert.deepEqual(listed.map((one) => [one.severity, one.code, one.place]), [
    ['error', 'invalid', place('Plasma')],
    ['error', 'invalid', place('Sony HT')],
  ]);
  assert.match(listed[0]!.message, /^the device Plasma's input cannot be sent every time: activity Film kijken puts it on DVB-S, which sets the device's TVInput by stepping/);
  assert.match(listed[1]!.message, /^the device Sony HT's input cannot be sent every time: activity Muziek puts it on Audio 2, which is reached by stepping/);

  assert.throws(() => buildFromRecipe(document, { builtAt: builtAtOf('h650-test') }), (error: unknown) => {
    assert.ok(error instanceof ComposeError, String(error));
    assert.equal(error.message, listed[0]!.message);
    return true;
  });

});

test('on the Harmony 350 the receiver\'s inputs of codes of their own are sent every start already, and the television\'s, which set states, are not built', slow(), () => {

  const document = recipe.open(json('h350-test'));
  const builtAt = builtAtOf('h350-test');

  assert.deepEqual(bytesOf(sending(document, 'Denon', true), builtAt), bytesOf(document, builtAt));
  assert.throws(() => bytesOf(sending(document, 'LG TV', true), builtAt), (error: unknown) => {
    assert.ok(error instanceof NotBuiltError, String(error));
    assert.equal(error.contract, 'composeNoScreenActivity for LG TV\'s input HDMI 1 sent every time, which sets the device\'s states');
    return true;
  });

});

/** The Touch's test setup with Watch a Blu-ray putting the television on HDMI 1 too, its Screen sent only on a change. */
function touchDocument(always: boolean): Recipe {

  const base = json('touch-test');
  base.activities.find((one: Json) => one.name === 'Watch a Blu-ray').devices.find((one: Json) => one.device === 'LG TV').input = 'HDMI 1';
  const opened = recipe.open(base);
  const screen = drivingOf(opened, 'LG TV').states!.get('Screen')!;
  const onAChange: DeviceState = {
    ...screen,
    values: screen.values.map((one) => (one.select === undefined ? one : {
      ...one,
      select: one.select.map((way) => ({ ...way, setType: 2 })),
    })),
  };
  const id = opened.devices.find((one) => one.name === 'LG TV')!.id!;
  const stated = recipe.setDevice(opened, id, { states: { Screen: onAChange } }).document;

  return always ? sending(stated, 'LG TV', true) : stated;

}

/** The documents a Touch document builds. */
function touchDocumentsOf(document: Recipe): SyncDocuments {

  const built = buildFromRecipe(document, { builtAt: builtAtOf('touch-test'), account: ACCOUNT });
  assert.equal(built.kind, 'documents');

  return (built as { documents: SyncDocuments }).documents;

}

/** The television's HDMI 1 input's actions, as its record in the device list writes them. */
function hdmiOneActions(documents: SyncDocuments): readonly FeatureAction[] {

  const lg = documents.DeviceList!.DevicesWithFeatures.find((one) => one.Device.Model === 'OLED65G36LA')!;
  const inputs = lg.DeviceFeatures!.find((one) => one.__type === 'InputFeature')!.Inputs!;

  return inputs.find((one) => one.InputName === 'HDMI 1')!.Actions!;

}

/** What the engine sends to the television when Watch a Blu-ray is started while Watch TV runs, by command. */
function televisionOnTheSwitch(documents: SyncDocuments): string[] {

  const engine = new TouchEngine(
    readConfiguration(documents),
    TIMING.low,
    (once) => once,
  );

  engine.start('Watch TV');
  engine.idle();

  return engine
    .start('Watch a Blu-ray')
    .filter((one) => one.device === 'LG TV')
    .map((one) => one.command.toLowerCase());

}

test('the Harmony Touch forces the television\'s Screen elsewhere before each input sets it, and its engine sends HDMI 1 again on a switch that keeps it there', slow(), () => {

  const without = touchDocumentsOf(touchDocument(false));
  const withIt = touchDocumentsOf(touchDocument(true));

  const shape = (actions: readonly FeatureAction[]) => actions.map((one) => [one.Order, one.__type, (one as Json)['DevActionType'], one.StateName, one.StateValue]);
  assert.deepEqual(shape(hdmiOneActions(without)), [[0, 'IRDevAction', 2, 'Screen', 'HDMI1']]);
  // Forced to the first value the input does not set, then set, which now differs and sends.
  assert.deepEqual(shape(hdmiOneActions(withIt)), [[0, 'IRDevAction', 1, 'Screen', 'Antenna'], [1, 'IRDevAction', 2, 'Screen', 'HDMI1']]);

  // The gate a sync runs before it delivers documents finds nothing in the forcing actions: what it finds in the set
  // with them is what it finds in the set without, which is about the made up account's household address.
  assert.deepEqual(HARMONY_TOUCH_FAMILY.check(withIt), HARMONY_TOUCH_FAMILY.check(without));

  // Watch TV leaves the television on HDMI 1, and Watch a Blu-ray asks for HDMI 1 again: only the setting sends it.
  assert.deepEqual(televisionOnTheSwitch(without), []);
  assert.deepEqual(televisionOnTheSwitch(withIt), ['inputhdmi1']);

});
