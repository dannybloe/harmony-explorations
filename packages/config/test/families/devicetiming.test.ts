/**
 * **A device's delays and its repeat count, stated in a document, built and read back**, `devices[].timing`,
 * requirements R16 and R17: a compiled family's build reads each member it keeps a place for, `Family.buildsTiming`,
 * over the catalogue's, and a takeover states the members the compile holds other values of.
 *
 * **What is claimed.**
 *
 * 1. **A stated delay reaches the configuration, and nothing else moves.** On the test setup of each compiled family a
 *    release builds, the Harmony 650's, the Harmony One's and the Harmony 350's, the plasma's delays are stated, and the
 *    configuration built is read back by the takeover's reader, `beginTakeover`: the plasma's members are the stated
 *    ones, and every other device reads back what the build stating nothing gives. The delay between devices is
 *    stated on the 650 alone, and the input delay on the One and on the 650 alone, on the device whose inputs are sent,
 *    the Denon, since those are the families keeping a place for them.
 * 2. **A stated repeat count reaches every code the device's family states no count for**, read off each record as
 *    the ratio of its first block to its held block, `irSendsPerPress`: every one of the plasma's records that says
 *    sends 2 per press where the build stating nothing gives 3, on all three families, and no other device's record
 *    moves.
 * 3. **What a family cannot store is listed by the check and refused by the build, in the same words**: a delay not
 *    a whole number of tenths of a second, a delay past the family's range, a repeat count below one, an input delay
 *    below the key delay, and on the Harmony 350 a key delay other than 100 ms on a device an activity puts on an input
 *    by its own codes. A member a family keeps no place for is not built, held by `unbuilt-fields.test.ts`.
 * 4. **A compile taken over and built again waits the same**, over Logitech's compiles of a Harmony 650 and a Harmony
 *    350 in the lab, every device kept on its own codes: the takeover states the delays the compile holds on every
 *    device, the check lists nothing, and the configuration built reads back every member the compile's does, each
 *    the same. The control: with the stated delays taken out of the document, 20 of the 650's 24 members read back
 *    otherwise, and 6 of the 350's 6.
 *
 * **What is not claimed.** What a remote does with any of it: nothing here has been written to a unit. Nor the
 * delays of a device whose power the configuration switches by no code, the takeover's KPN on Logitech's compile of a
 * Harmony One: the compile waits after a power list that sends nothing, and a build composes such a device with no
 * power, so its delays have nowhere to be read back from. A document stating no timing builds what it built before,
 * held by every reference's fingerprint, `test/recipe/references.test.ts`.
 *
 * The builds of a whole setup are in the slow tier; the refusals and the 350's round trip are not.
 *
 * **Which models**: the Harmony One, 650 and 350 built and read; the 600 and the 700 share the 650's family and are
 * not built here; the Harmony 300 shares the 350's.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { needing, require_, skipUnless, slow } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, devices, finishTakeover, parse, payloadOf, recipe, type Container, type Recipe,
} from '../../src/node.ts';
import { irGroups, irSendsPerPress } from '../../src/internal.ts';

type Json = Record<string, any>;

const REFERENCES = new URL('../references/', import.meta.url);
const BUILT = JSON.parse(readFileSync(new URL('references.json', REFERENCES), 'utf8')) as Json[];
const builtAt = (name: string): string => BUILT.find((one) => one.name === name)!.builtAt as string;

/** A reference document, as version 2, with the named devices' timing stated. */
function stating(name: string, timing: Readonly<Record<string, Json>> = {}): Json {

  const json = structuredClone(JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')) as Json);
  json.version = 2;
  for (const [device, members] of Object.entries(timing)) {
    (json.devices as Json[]).find((one) => one.name === device)!.timing = members;
  }

  return json;

}

/** The configuration a document builds, our record left out, since it carries the document. */
function configuration(json: Json | Recipe, at: string): Container {

  const built = buildFromRecipe(json, { builtAt: at, record: false });
  assert.equal(built.kind, 'configuration');

  return parse((built as { bytes: Uint8Array }).bytes);

}

/** Each device's delays as the takeover reads them off a configuration, by name. */
function timingsOf(c: Container): Map<string, Json> {
  return new Map(beginTakeover(c).devices.map((one) => [one.name ?? `#${one.index}`, { ...one.timing }]));
}

/** Each device's records by how many times a press sends the code, by the device list's name. */
function repeatsOf(c: Container): Map<string, Json> {

  const counts = new Map<string, Json>();
  for (const device of devices(c)) {
    if (device.group === undefined) continue;
    const tally: Json = {};
    for (const address of irGroups(c)![device.group]!.addresses) {
      const sends = String(irSendsPerPress(c, address) ?? 'unsaid');
      tally[sends] = (tally[sends] ?? 0) + 1;
    }
    counts.set((device.name ?? '').replaceAll('_', ' '), tally);
  }

  return counts;

}

/** Every device but one, as two maps hold them, for "nothing else moves". */
function others(map: Map<string, Json>, device: string): [string, Json][] {
  return [...map].filter(([name]) => name !== device);
}

const PLASMA = 'Plasma';

/** Per test setup, the delays stated on the plasma: those the family keeps a place for, each other than the build's. */
const STATED: readonly (readonly [string, Json])[] = [
  ['h650-test', { powerOnDelay: 3200, interDeviceDelay: 1100, interKeyDelay: 300 }],
  ['one-test', { powerOnDelay: 3200, interKeyDelay: 300 }],
  ['h350-test', { powerOnDelay: 3200, interKeyDelay: 300 }],
];

test('a device\'s stated delays reach the configuration of each compiled family, read back as stated, and no other device\'s move', slow(), () => {
  for (const [name, members] of STATED) {
    const base = timingsOf(configuration(stating(name), builtAt(name)));
    const tuned = timingsOf(configuration(stating(name, { [PLASMA]: members }), builtAt(name)));
    // The control: the build stating nothing waits otherwise on every member stated.
    for (const [member, value] of Object.entries(members)) {
      assert.notEqual(base.get(PLASMA)![member], value, `${name}: the plasma's ${member} without the document`);
    }
    assert.deepEqual(tuned.get(PLASMA), { ...base.get(PLASMA), ...members }, name);
    assert.deepEqual(others(tuned, PLASMA), others(base, PLASMA), name);
  }
});

test('a device\'s stated input delay reaches the configuration of the Harmony One and the Harmony 650, on the device whose inputs are sent', slow(), () => {
  for (const name of ['h650-test', 'one-test']) {
    const base = timingsOf(configuration(stating(name), builtAt(name)));
    const tuned = timingsOf(configuration(stating(name, { Denon: { inputDelay: 1500 } }), builtAt(name)));
    assert.equal(base.get('Denon')!.inputDelay, 1000, name);
    assert.deepEqual(tuned.get('Denon'), { ...base.get('Denon'), inputDelay: 1500 }, name);
    assert.deepEqual(others(tuned, 'Denon'), others(base, 'Denon'), name);
  }
});

test('a device\'s stated repeat count reaches every code of the device on each compiled family, and no other device\'s', slow(), () => {
  for (const name of ['h650-test', 'one-test', 'h350-test']) {
    const base = repeatsOf(configuration(stating(name), builtAt(name)));
    const tuned = repeatsOf(configuration(stating(name, { [PLASMA]: { pressMinRepeats: 2 } }), builtAt(name)));
    const { unsaid, ...said } = base.get(PLASMA)!;
    assert.deepEqual(Object.keys(said), ['3'], `${name}: the plasma's codes send three a press without the document`);
    assert.deepEqual(tuned.get(PLASMA), { 2: said['3'], ...(unsaid === undefined ? {} : { unsaid }) }, name);
    assert.deepEqual(others(tuned, PLASMA), others(base, PLASMA), name);
  }
});

test('a device\'s timing a family cannot store is listed by the check and refused by the build, in the same words', () => {
  const cases: readonly (readonly [string, string, Json, string])[] = [
    ['h650-test', PLASMA, { powerOnDelay: 1234 }, 'the device Plasma\'s power on delay of 1234 ms is not a whole number of tenths of a second, which is what a Harmony 650 stores'],
    ['h650-test', PLASMA, { interDeviceDelay: 2500 }, 'the device Plasma\'s delay between devices of 2500 ms is not 0 to 2000 ms, which is what a Harmony 650 takes'],
    ['h650-test', PLASMA, { pressMinRepeats: 0 }, 'the device Plasma\'s repeat count of 0 is not from 1, which is what a Harmony 650 takes'],
    ['one-test', PLASMA, { powerOnDelay: 30000 }, 'the device Plasma\'s power on delay of 30000 ms is not 100 to 25500 ms, which is what a Harmony One takes'],
    ['h650-test', 'Denon', { inputDelay: 200, interKeyDelay: 500 }, 'the device Denon\'s delays cannot be built as stated: the input delay 200 ms is below the key delay 500 ms, and no compile shows which one an input\'s sends wait'],
    ['h350-test', 'Denon', { interKeyDelay: 200 }, 'Denon\'s key delay is 200 ms, and an input\'s send is measured only on devices whose key delay is 100 ms'],
  ];
  for (const [name, device, members, words] of cases) {
    const json = stating(name, { [device]: members });
    const listed = recipe.check(recipe.open(json as Recipe)).filter((one) => one.severity === 'error').map((one) => one.message);
    assert.deepEqual(listed, [words], `${name} ${JSON.stringify(members)}`);
    assert.throws(() => buildFromRecipe(json, { builtAt: builtAt(name), record: false }), { message: words });
  }
});

/**
 * Logitech's compile taken over with every device kept on its own codes, built, and taken over again: each device's
 * delays read off the compile and off the build, and the document's devices' timing, by name.
 */
function roundTrip(image: string, model: { name: string; skin: number }, without: boolean) {

  const original = beginTakeover(parse(payloadOf(require_(image))));
  const finished = finishTakeover(original, { model, devices: [] });
  const document = without
    ? recipe.open({ ...finished.document, devices: finished.document.devices.map(({ timing: _, ...rest }) => rest) })
    : finished.document;
  assert.deepEqual(recipe.check(document), []);
  const again = timingsOf(configuration(document, '2026-11-20T09:00:00'));

  let members = 0;
  let differ = 0;
  for (const device of original.devices) {
    const before: Json = device.timing ?? {};
    const after = again.get(device.name!) ?? {};
    for (const member of new Set([...Object.keys(before), ...Object.keys(after)])) {
      members += 1;
      if (before[member] !== after[member]) differ += 1;
    }
  }

  return {
    members,
    differ,
    stating: finished.document.devices.filter((one) => one.timing !== undefined).length,
    devices: finished.document.devices.length,
  };

}

test('Logitech\'s compile of a Harmony 650 taken over: every device\'s delays stated, and built and taken over again every member waits the same', needing(skipUnless('h650_steps_config'), slow()), () => {
  const model = { name: 'Harmony 650', skin: 72 };
  assert.deepEqual(roundTrip('h650_steps_config', model, false), { members: 24, differ: 0, stating: 7, devices: 7 });
  // The control: without the stated delays the build waits otherwise on 20 of the 24.
  assert.deepEqual(roundTrip('h650_steps_config', model, true), { members: 24, differ: 20, stating: 7, devices: 7 });
});

test('Logitech\'s compile of a Harmony 350 taken over: every device\'s delays stated, and built and taken over again every member waits the same', skipUnless('h350_config'), () => {
  const model = { name: 'Harmony 350', skin: 104 };
  assert.deepEqual(roundTrip('h350_config', model, false), { members: 6, differ: 0, stating: 3, devices: 3 });
  assert.deepEqual(roundTrip('h350_config', model, true), { members: 6, differ: 6, stating: 3, devices: 3 });
});
