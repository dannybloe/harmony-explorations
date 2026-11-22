/**
 * **A takeover begun from a configuration, a chosen device held against it, and the document it ends in**,
 * `beginTakeover`, `choiceFit` and `finishTakeover`,
 * requirement R83, decision 50: what a configuration says of its devices and activities, what it leaves for a person
 * to say, and how many of a device's codes the code set of a device chosen for it holds.
 *
 * **Over what.** The test setups this repository holds as documents, built here for a Harmony 650 and a Harmony One,
 * and the configuration read as one made by somebody else would be: through the readers alone, never through our
 * record inside it. The documents carry their devices' definitions, so each device on the "remote" has a right
 * choice, its own definition, and six wrong ones, the other devices'.
 *
 * **What is claimed.**
 *
 * * The takeover lists the setup's seven devices and five activities by the names the remote shows, and leaves every
 *   device to be chosen and nothing to be named.
 * * An activity's devices are the document's, in the document's order: those its start switches on, every other
 *   device switched off but the one no start switches off, and an input for each device the document puts on one. Each input's numbers are one code,
 *   and that code is the command of the device's own definition that switches to the input the document names.
 * * Held against its own definition a device's numbers are all in it, on six of the seven; held against any other
 *   device's, none is. **That zero is the control**: the count tells a right choice from a wrong one.
 * * The seventh, the receiver, holds 86 of its 110: the count is a count and no verdict, which is why an application
 *   shows it and the person judges. Which 24 its definition lacks is not gone into here.
 * * A device that sends nothing fits every choice with 0 of 0.
 * * Finished, `finishTakeover`, with each device's own definition chosen and each activity's kind given, the document
 *   holds the devices and the activities of the document the configuration was built from: every activity's devices
 *   in order, each input by name and each role. With no kind given three of five are assumed right, each said to be
 *   assumed, and the roles are still the document's.
 * * A device with no choice is left out with every use of it, and an input the chosen device lists otherwise is said
 *   to be uncertain or not named; each is in what the takeover says it left.
 *
 * * **On a configuration Logitech's software built**, its compile of the same test setup for a Harmony 650, read from
 *   the lab: with the setup's devices chosen by name and each activity's kind given, the document's activities are
 *   the setup's on five of five, devices, order, inputs and roles, and the one thing left is a key of one activity
 *   that sends a command of a device the activity does not use.
 *
 * **What is not claimed.** Anything about another configuration Logitech's software built, a Harmony One's, 600's or
 * 700's: none is held beside a document of its setup. Nor an input's name: a configuration states none, and an input
 * is named by its place among the chosen device's inputs.
 *
 * **Which models**: built and read for the Harmony 650 and the Harmony One.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { require_, skipUnless } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, choiceFit, codeKey, finishTakeover, parse, payloadOf, recipe,
  type CarriedDevice, type Recipe, type RecipeDevice, type TakeoverChoices,
} from '../../src/node.ts';

/** A reference setup's document, and the takeover begun from the configuration it builds to. */
function taken(name: string) {
  const document = recipe.open(JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Recipe);
  const built = buildFromRecipe(document, { builtAt: '2026-11-20T09:00:00' });
  assert.equal(built.kind, 'configuration');
  return { document, takeover: beginTakeover(parse((built as { bytes: Uint8Array }).bytes)) };
}

/** A document's device as a source would hand it to be chosen. */
const asChoice = (device: RecipeDevice): CarriedDevice => ({
  source: 'archive', entry: device.device, definition: device.definition!, protocols: [],
});

/** The device of the test setups no activity's start switches off: a device left as it is where it is not used. */
const LEFT_ON = 3;

for (const name of ['h650-test', 'one-test']) {
  test(`${name}: the takeover lists the devices and activities the remote shows, every device to be chosen and nothing to be named`, () => {
    const { takeover } = taken(name);
    // The names as the document gave them: a configuration writes a space as an underscore, and the takeover gives
    // the space back.
    assert.deepEqual(takeover.devices.map((one) => one.name), ['LG TV', 'Plasma', 'Denon', 'KPN', 'Kodi', 'Switch', 'Sony HT']);
    assert.deepEqual(takeover.devices.map((one) => one.numbers.length), [60, 63, 110, 35, 59, 7, 54]);
    assert.ok(takeover.devices.every((one) => one.numbers.length <= one.codes && new Set(one.numbers).size === one.numbers.length));
    assert.deepEqual(takeover.activities.map((one) => [one.name, one.devices]), [
      ['TV kijken', [0, 3, 2]],
      ['Film kijken', [1, 4, 2]],
      ['Muziek', [4, 6]],
      ['Kodi kijken', [0, 4, 5]],
      ['Plasma kijken', [1, 3]],
    ]);
    assert.deepEqual(takeover.open, takeover.devices.map((one) => ({ need: 'choose-device', device: one.index })));
  });

  test(`${name}: an activity states the devices it switches on, in the document's order, the rest switched off, and each input by its code`, () => {

    const { document, takeover } = taken(name);
    const indexOf = new Map(document.devices.map((device, index) => [device.name, index]));

    for (const [at, activity] of takeover.activities.entries()) {

      const stated = document.activities[at]!.devices;
      const used = stated.map((one) => indexOf.get(one.device)!);

      // Switched on in the order the document lists the activity's devices. Every other device is switched off but
      // one: no start of this setup switches the fourth device off, so an activity that does not use it says
      // nothing of it, and it is in neither list.
      assert.deepEqual(activity.switchesOn, used);
      assert.deepEqual(activity.devices, used);
      assert.deepEqual(
        activity.switchesOff,
        takeover.devices.map((one) => one.index).filter((one) => !used.includes(one) && one !== LEFT_ON),
      );

      // An input for exactly the devices the document puts on one, in the same order.
      assert.deepEqual(
        activity.inputs.map((input) => input.device),
        stated.filter((one) => one.input !== undefined).map((one) => indexOf.get(one.device)!),
      );

    }

    // Each input's numbers name the commands of the device's own definition that spell one of them. One code each;
    // the switch's code is held by two commands of its definition, and the last is an input reached by one code sent
    // more than once, of which the numbers say which code and not how often.
    const commands = takeover.activities.map((activity) => activity.inputs.map((input) => {
      assert.equal(input.numbers.length, 1);
      return document.devices[input.device]!.definition!.commands
        .filter((command) => [...command.keycode.matchAll(/\(0x([0-9A-Fa-f]+)\)/g)]
          .some((value) => input.numbers.includes(codeKey(value[1]!))))
        .map((command) => command.name);
    }));

    assert.deepEqual(commands, [
      [['InputHdmi1'], ['InputCbl/Sat']],
      [['InputHdmi2'], ['InputMediaPlayer']],
      [['Function']],
      [['InputHdmi3'], ['2', 'Input2']],
      [['InputHdmi1']],
    ]);

    assert.deepEqual(
      document.activities.map((activity) => activity.devices.flatMap((one) => one.input ?? [])),
      [['HDMI 1', 'CBL/SAT'], ['HDMI 2', 'Media Player'], ['Audio 2'], ['HDMI 3', 'Input 2'], ['HDMI 1']],
    );

  });

  test(`${name}: a device held against its own definition and against every other's`, () => {
    const { document, takeover } = taken(name);
    const fits = takeover.devices.map((device) => document.devices.map((choice) => choiceFit(device, asChoice(choice)).held));
    // Row by row the remote's device, column by column the document's: its own holds them, no other holds one.
    assert.deepEqual(fits, [
      [60, 0, 0, 0, 0, 0, 0],
      [0, 63, 0, 0, 0, 0, 0],
      [0, 0, 86, 0, 0, 0, 0],
      [0, 0, 0, 35, 0, 0, 0],
      [0, 0, 0, 0, 59, 0, 0],
      [0, 0, 0, 0, 0, 7, 0],
      [0, 0, 0, 0, 0, 0, 54],
    ]);
    const receiver = choiceFit(takeover.devices[2]!, asChoice(document.devices[2]!));
    assert.deepEqual([receiver.held, receiver.of, receiver.missing.length], [86, 110, 24]);
    assert.ok(receiver.missing.every((number) => takeover.devices[2]!.numbers.includes(number)));
  });
}

/** What a document says of its activities that a takeover is held to: kind, devices by name, inputs and roles. */
const statedActivities = (document: Recipe) => {
  const nameOf = new Map(document.devices.map((device) => [device.id ?? device.name, device.name]));
  return document.activities.map((activity) => ({
    name: activity.name,
    type: activity.type,
    devices: activity.devices.map((one) => ({
      device: nameOf.get(one.device) ?? one.device,
      input: one.input,
      roles: one.roles,
    })),
  }));
};

/** The kinds a takeover assumes for the test setup's five activities: right on the first three. */
const ASSUMED_TYPES = ['WatchTV', 'WatchDvd', 'ListenToMusic', 'WatchDvd', 'WatchTV'];

for (const name of ['h650-test', 'one-test']) {
  test(`${name}: finished with each device's own definition and each activity's kind, the document's devices and activities are the ones it was built from`, () => {

    const { document, takeover } = taken(name);

    const choices: TakeoverChoices = {
      model: document.model,
      devices: document.devices.map((device, index) => ({ device: index, chosen: asChoice(device) })),
      activities: document.activities.map((activity, index) => ({ activity: index, type: activity.type })),
    };

    const finished = finishTakeover(takeover, choices);

    assert.deepEqual(finished.left, []);
    assert.deepEqual(finished.document.model, document.model);
    assert.deepEqual(
      finished.document.devices.map((one) => [one.name, one.device, one.definition?.commands.length]),
      document.devices.map((one) => [one.name, one.device, one.definition?.commands.length]),
    );

    // Every activity: its devices in the document's order, each input by name, each role.
    assert.deepEqual(statedActivities(finished.document), statedActivities(document));

    // A document a build takes: the check finds nothing in it.
    assert.deepEqual(recipe.check(finished.document), []);

  });

  test(`${name}: with no kind given each is assumed from the roles and said to be, and the roles are the document's all the same`, () => {

    const { document, takeover } = taken(name);

    const finished = finishTakeover(takeover, {
      model: document.model,
      devices: document.devices.map((device, index) => ({ device: index, chosen: asChoice(device) })),
    });

    assert.deepEqual(finished.left, takeover.activities.map((one) => ({ left: 'type-assumed', activity: one.index })));
    assert.deepEqual(finished.document.activities.map((one) => one.type), ASSUMED_TYPES);

    // A kind the document states as Custom cannot be read back, so two of five differ; a player's role follows the
    // kind, and on these two the assumed kind gives the role the document states.
    assert.deepEqual(
      statedActivities(finished.document).map((one) => one.devices),
      statedActivities(document).map((one) => one.devices),
    );

  });
}

test('a device no choice is made for is left out, with every use of it, and said to be', () => {

  const { document, takeover } = taken('h650-test');

  // Every device but the receiver, the third, which three activities use.
  const finished = finishTakeover(takeover, {
    model: document.model,
    devices: document.devices.flatMap((device, index) => (index === 2 ? [] : [{ device: index, chosen: asChoice(device) }])),
    activities: document.activities.map((activity, index) => ({ activity: index, type: activity.type })),
  });

  assert.deepEqual(finished.left, [
    { left: 'device-left-out', device: 2 },
    { left: 'activity-device-left-out', activity: 0, device: 2 },
    { left: 'activity-device-left-out', activity: 1, device: 2 },
  ]);
  assert.deepEqual(finished.document.devices.map((one) => one.name), ['LG TV', 'Plasma', 'KPN', 'Kodi', 'Switch', 'Sony HT']);
  assert.deepEqual(statedActivities(finished.document)[0]!.devices.map((one) => one.device), ['LG TV', 'KPN']);

});

test('an input is named by its place in the chosen device, and said to be uncertain or not named where the chosen device lists otherwise', () => {

  const { document, takeover } = taken('h650-test');
  const own = document.devices.map((device, index) => ({ device: index, chosen: asChoice(device) }));

  /** The first device's own definition with its inputs cut to the first `count`. */
  const cut = (count: number): CarriedDevice => {
    const chosen = asChoice(document.devices[0]!);
    const record = chosen.definition.record as { inputs: { list: unknown[] } };
    return {
      ...chosen,
      definition: {
        ...chosen.definition,
        record: { ...record, inputs: { ...record.inputs, list: record.inputs.list.slice(0, count) } },
      },
    };
  };

  // The television is put on its fourth input by the first activity and on its sixth by the fourth. Cut to five
  // inputs the fourth is still named, on a list of another length; the sixth is not there.
  const finished = finishTakeover(takeover, {
    model: document.model,
    devices: [{ device: 0, chosen: cut(5) }, ...own.slice(1)],
    activities: document.activities.map((activity, index) => ({ activity: index, type: activity.type })),
  });

  assert.deepEqual(finished.left, [
    { left: 'input-uncertain', activity: 0, device: 0 },
    { left: 'input-not-named', activity: 3, device: 0 },
  ]);
  assert.equal(finished.document.activities[0]!.devices[0]!.input, 'HDMI 1');
  assert.equal(finished.document.activities[3]!.devices[0]!.input, undefined);

});

test('Logitech\'s own compile of the test setup, taken over with the setup\'s devices chosen: the devices, inputs and roles of the document on five activities of five', skipUnless('h650_test_config'), () => {

  const { document } = taken('h650-test');
  const takeover = beginTakeover(parse(payloadOf(require_('h650_test_config'))));

  // Logitech's software lists the devices and the activities in an order of its own, so each is found by name.
  const choices = takeover.devices.map((device) => ({
    device: device.index,
    chosen: asChoice(document.devices.find((one) => one.name === device.name)!),
  }));

  // Each device's own definition holds every number the compile sends for it, and the receiver's 86 of 110 as on
  // our own build.
  assert.deepEqual(
    takeover.devices.map((device, at) => [device.name, choiceFit(device, choices[at]!.chosen).held, device.numbers.length]),
    [['Plasma', 63, 63], ['KPN', 35, 35], ['Denon', 86, 110], ['Kodi', 59, 59], ['Sony HT', 54, 54], ['LG TV', 60, 60], ['Switch', 7, 7]],
  );

  const finished = finishTakeover(takeover, {
    model: document.model,
    devices: choices,
    activities: takeover.activities.map((activity) => ({
      activity: activity.index,
      type: document.activities.find((one) => one.name === activity.name)!.type,
    })),
  });

  const wanted = new Map(statedActivities(document).map((one) => [one.name, one]));

  assert.deepEqual(finished.document.activities.map((one) => one.name), ['Kodi kijken', 'Film kijken', 'Plasma kijken', 'Muziek', 'TV kijken']);
  assert.deepEqual(statedActivities(finished.document), statedActivities(finished.document).map((one) => wanted.get(one.name)));

  // The film activity sends a command of the box, which the activity does not use: chosen in the account the compile
  // was made from, said to be left out. The red key of the television activity sends several codes, which a document
  // states as a sequence and the takeover does not read yet. Every input sits on a list of the length the compile
  // keeps, so none is uncertain.
  assert.deepEqual(finished.left, [
    { left: 'activity-keys-left-out', activity: 1, device: 1 },
    { left: 'key-left-out', activity: 4, scan: 13, key: 'Red' },
  ]);

  // The keys Logitech's compile binds otherwise than a build of the document would, stated in the document: 16 on
  // the five activities, each a command of a device the activity uses.
  const KODI_KEYS = [['SkipBack', 'SkipBackward'], ['PrevChannel', 'Prev'], ['Select', 'Ok'], ['Enter', 'Enter']];
  const BOX_KEYS = [['SkipBack', 'Replay'], ['SkipForward', 'Advance']];

  assert.deepEqual(
    finished.document.activities.map((one) => (one.keys ?? []).map((key) => [key.key, 'command' in key.action ? key.action.command : undefined])),
    [KODI_KEYS, KODI_KEYS, BOX_KEYS, KODI_KEYS, BOX_KEYS],
  );

  // A document a build takes, and built and taken over again it states the same keys and leaves nothing.
  assert.deepEqual(recipe.check(finished.document), []);

  const built = buildFromRecipe(finished.document, { builtAt: '2026-11-20T09:00:00' });
  const again = beginTakeover(parse((built as { bytes: Uint8Array }).bytes));
  const refinished = finishTakeover(again, {
    model: document.model,
    devices: again.devices.map((device) => ({
      device: device.index,
      chosen: asChoice(document.devices.find((one) => one.name === device.name)!),
    })),
    activities: again.activities.map((activity) => ({
      activity: activity.index,
      type: document.activities.find((one) => one.name === activity.name)!.type,
    })),
  });

  const keysOf = (from: Recipe) => new Map(from.activities.map((one) => [
    one.name,
    new Map((one.keys ?? []).map((key) => [key.key, key.action])),
  ]));

  assert.deepEqual(refinished.left, []);
  assert.deepEqual(keysOf(refinished.document), keysOf(finished.document));

});

for (const name of ['h650-test', 'one-test']) {
  test(`${name}: a key a person chose otherwise comes back in the document, and every other key is the build's own`, () => {

    const { document } = taken(name);

    // The menu key of the first activity given a command of that activity's first device, one no default puts there.
    const activity = document.activities[0]!;
    const device = document.devices.find((one) => [one.id, one.name].includes(activity.devices[0]!.device))!;
    const before = recipe.key(document, { owner: { activity: activity.id! }, key: 'Menu' });
    const built0 = before.presses[0]?.action;
    const command = device.definition!.commands.findLast((one) => one.keycode.includes('(0x')
      && !(built0 !== undefined && 'command' in built0 && built0.command === one.name))!.name;
    const chosen = recipe.setKey(
      document,
      { owner: { activity: activity.id! }, key: 'Menu' },
      { device: device.id!, command },
    ).document;

    const built = buildFromRecipe(chosen, { builtAt: '2026-11-20T09:00:00' });
    const takeover = beginTakeover(parse((built as { bytes: Uint8Array }).bytes));

    // The takeover reads the key by its word, with the one code it sends.
    const read = takeover.activities[0]!.keys.find((one) => one.key === 'Menu')!;
    assert.equal(read.sends.length, 1);

    const finished = finishTakeover(takeover, {
      model: document.model,
      devices: document.devices.map((one, index) => ({ device: index, chosen: asChoice(one) })),
      activities: document.activities.map((one, index) => ({ activity: index, type: one.type })),
    });

    assert.deepEqual(finished.left, []);
    assert.deepEqual(
      finished.document.activities.map((one) => (one.keys ?? []).map((key) => [key.key, 'command' in key.action ? key.action.command : undefined])),
      [[['Menu', command]], [], [], [], []],
    );

  });
}

test('a device that sends nothing fits every choice with 0 of 0', () => {
  const { document } = taken('h650-test');
  const silent = { index: 0, name: 'Wii', codes: 0, numbers: [] };
  assert.deepEqual(choiceFit(silent, asChoice(document.devices[0]!)), { held: 0, of: 0, missing: [] });
});
