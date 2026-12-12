/**
 * **What every key of a Harmony 300's or 350's document does, as the toolkit answers it**: `recipe.keyNames`,
 * `recipe.keys` and `recipe.key` on the two models whose family states no maps, answered off a build of the document,
 * `families/harmony-300-350/keyanswers.ts`, and the device keys a device is put on, `recipe.addDevice` and
 * `recipe.setDevice`, as the model's capabilities state them.
 *
 * **What is claimed**:
 *
 * * **The places**: a Harmony 350 has 54, the 49 its printing gives a word and the five the remote binds outside every
 *   device's map, the four device keys and Watch TV, each listed as bound by the remote with why. The European Harmony
 *   300 has 51 the same way, 46 and five. `setKey` refuses a device key as unknown with that why, and the check lists a
 *   document's choice on one with the code `unknown-key`, where a word no remote has is `unknown` too and not on this
 *   model is kept for a key the model lacks.
 * * **The answers, on a document of the Harmony 350 holding a television, a cable box and a receiver**: the cable
 *   box's Input sends the television's InputNext and its volume and mute keys the receiver's, which is how these remotes
 *   lay a device's map, `reference/remotes/harmony-350/keys.md`; its Menu its own Menu; its power key and its two
 *   favourite keys holding channels answer no press and say what the build binds there; a key the map leaves empty
 *   answers nothing as the default; a key the document chooses answers the person's choice. An activity answers no key,
 *   since an activity's map binds none on these remotes.
 * * **The measurement behind `keyanswers.ts`'s docstring**: over the Harmony 350's whole test setup, eight devices on
 *   all eight presses of the four device keys, every key of every device's map answers a press but the power key and
 *   the favourite keys holding a channel, and every one of those answers why. Counted exactly.
 * * **A document the build refuses stops the keys** with the build's own sentence, as a recipe error.
 * * **The device keys**: `addDevice` puts each new device on the first free press, the four short presses in place
 *   order and then the four long ones, and refuses a ninth as over the limit; `setDevice` refuses place 4 and a negative
 *   place, the first not on this model, since a place the remote lacks is a part it lacks, `RefusalReason` in
 *   `recipe/changes.ts`, and takes 0 to 3 with either press. A document that reached place 4 another way, opened from
 *   a file, is listed by the check in words naming the device key.
 *
 * **The controls**: each test was run with the code it holds taken out by a string replacement, and failed: the
 * family's `resolve`, the toolkit's answer of a key said in words, the first free key in `addDevice`, the place check
 * in `setDevice`, the remote's places in `setKey` and the check, and the setup's wording of a stray place.
 *
 * Scope: the Harmony 350, skin 104, and the European Harmony 300, skin 79; nothing attached, no archive, the devices'
 * definitions carried by the documents.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { recipe, type Recipe } from '../../../src/index.ts';
import { BuildStopsAnswer } from '../../../src/recipe/recipe.ts';

const REFERENCES = new URL('../../references/', import.meta.url);

/** The Harmony 350's test setup, opened: eight devices on all eight presses, their definitions carried. */
const h350Test = (): Recipe => recipe.open(JSON.parse(readFileSync(new URL('h350-test.json', REFERENCES), 'utf8')));

/**
 * A document of `model` made the way an application makes one, by name alone, holding the test setup's LG TV, KPN
 * and Denon added in that order, so each takes the next free device key, and the KPN's favourite channels 7 and 12.
 */
function threeDevices(model: string): Recipe {

  const reference = h350Test();
  let document = recipe.create({ name: model });

  for (const name of ['LG TV', 'KPN', 'Denon']) {
    const from = reference.devices.find((one) => one.name === name)!;
    const device = {
      source: 'library' as const,
      entry: from.device,
      definition: from.definition!,
      protocols: reference.protocols ?? [],
    };
    document = recipe.addDevice(document, { name, device }).document;
  }

  const kpn = document.devices[1]!.id!;
  document = recipe.setFavourites(document, kpn, [{ channel: '7' }, { channel: '12' }]).document;

  // Each device's map worked out again over the three: a device's map is worked out when it is added, and on these
  // remotes the television's volume keys go to the receiver added after it only once a person resets them.
  for (const one of document.devices) document = recipe.resetKeys(document, { device: one.id! }).document;

  return document;

}

/** A key's answer as one line: each press's action as `device command`, `nothing`, or the why where none. */
function said(document: Recipe, device: string, key: string): string {

  const answer = recipe.key(document, { owner: { device }, key });
  if (answer.presses.length === 0) return `why: ${answer.why ?? ''}`;

  return answer.presses
    .map((press) => {
      const action = 'action' in press ? press.action : undefined;
      const what = action === undefined ? '?' : 'nothing' in action ? 'nothing' : 'command' in action ? `${action.device} ${action.command}` : JSON.stringify(action);
      return `${what}${press.isDefault ? '' : ' (chosen)'}`;
    })
    .join(', ');

}

test('the places: 54 on a Harmony 350 and 51 on the European Harmony 300, the device keys and Watch TV bound by the remote with why', () => {

  for (const [model, count, deviceKeys] of [
    ['Harmony 350', 54, ['TvMedia', 'CablePc', 'AvrGame', 'DvdMusic']],
    ['Harmony 300', 51, ['Tv', 'CableSat', 'Dvd', 'VcrAux']],
  ] as const) {
    const places = recipe.keyNames(recipe.create({ name: model }));
    assert.equal(places.length, count, model);
    const remote = places.filter((one) => !one.built);
    assert.deepEqual(remote.map((one) => one.key), [...deviceKeys, 'WatchTV'], model);
    assert.ok(remote.every((one) => one.boundBy === 'remote' && typeof one.why === 'string' && one.why.length > 0), model);
    const built = places.filter((one) => one.built);
    assert.ok(built.every((one) => one.boundBy === 'device' && one.presses.join() === 'short'), model);
  }

});

test('a device key is refused by setKey as unknown with why, and a document choosing one is listed by the check as unknown-key', () => {

  const document = threeDevices('Harmony 350');
  const place = { owner: { device: 'd2' }, key: 'TvMedia' };

  assert.throws(() => recipe.setKey(document, place, { nothing: true }), (error: unknown) => error instanceof recipe.ChangeRefused
    && error.reason === 'unknown' && /maps bind no key named TvMedia: /.test(error.message));

  // The same choice, written into the document as a file would carry it, is listed by the check with the code the
  // refusal carries.
  const json = JSON.parse(JSON.stringify(document));
  json.devices[1].keys = [{ key: 'TvMedia', action: { nothing: true } }];
  const problems = recipe.check(recipe.open(json));
  assert.deepEqual(problems.filter((one) => one.code === 'unknown-key').length, 1);
  assert.match(problems.find((one) => one.code === 'unknown-key')!.message, /maps bind no key of that name: /);

});

test('the cable box\'s keys on a Harmony 350: Input from the television, volume from the receiver, power and favourites said in words, an empty key nothing, a choice the person\'s', () => {

  const document = threeDevices('Harmony 350');
  assert.deepEqual(document.devices.map((one) => [one.name, one.key]), [
    ['LG TV', { place: 0, press: 'short' }],
    ['KPN', { place: 1, press: 'short' }],
    ['Denon', { place: 2, press: 'short' }],
  ]);

  assert.equal(said(document, 'd2', 'Input'), 'd1 InputNext');
  assert.equal(said(document, 'd2', 'VolumeUp'), 'd3 VolumeUp');
  assert.equal(said(document, 'd2', 'VolumeMute'), 'd3 Mute');
  assert.equal(said(document, 'd2', 'Menu'), 'd2 Menu');
  assert.match(said(document, 'd2', 'Power'), /^why: the build binds this key to the device's own power/);
  assert.equal(said(document, 'd2', 'Favorite1'), 'why: the build puts favourite channel 7 on this key, which the device\'s favourite channels state');
  assert.equal(said(document, 'd2', 'Favorite2'), 'why: the build puts favourite channel 12 on this key, which the device\'s favourite channels state');
  assert.equal(said(document, 'd2', 'Favorite3'), 'nothing');

  // A choice on a key, the person's, and every other key as before.
  const before = recipe.keys(document, { device: 'd2' });
  const chosen = recipe.setKey(document, { owner: { device: 'd2' }, key: 'Menu' }, { device: 'd2', command: 'Guide' }).document;
  assert.equal(said(chosen, 'd2', 'Menu'), 'd2 Guide (chosen)');
  const after = recipe.keys(chosen, { device: 'd2' });
  assert.deepEqual(after.filter((one) => one.key !== 'Menu'), before.filter((one) => one.key !== 'Menu'));

  // An activity's map binds no key on these remotes: the test setup's one activity, Watch TV, answers none.
  const opened = h350Test();
  assert.equal(opened.activities.length, 1);
  assert.deepEqual(recipe.keys(opened, { activity: opened.activities[0]!.id! }), []);

});

test('over the Harmony 350\'s whole test setup every key of every device\'s map answers a press, but the power key and the favourite keys holding a channel, which say why', () => {

  const document = h350Test();
  const unsaid: string[] = [];
  let pressed = 0;

  for (const device of document.devices) {
    for (const key of recipe.keys(document, { device: device.id! })) {
      if (key.presses.length > 0) {
        pressed += 1;
        continue;
      }
      assert.ok(typeof key.why === 'string' && key.why.length > 0, `${device.name} ${key.key}`);
      unsaid.push(`${device.name} ${key.key}`);
    }
  }

  // The favourite channels the setup states, on the KPN alone, five, on the five favourite keys.
  const kpn = document.devices.find((one) => one.name === 'KPN')!;
  assert.deepEqual((document.favourites ?? []).map((one) => [one.device, one.channels.length]), [[kpn.name, 5]]);

  const powers = document.devices.map((one) => `${one.name} Power`);
  const channels = ['Favorite1', 'Favorite2', 'Favorite3', 'Favorite4', 'Favorite5'].map((key) => `KPN ${key}`);
  assert.deepEqual([...unsaid].sort(), [...powers, ...channels].sort());

  // Eight devices of 49 keys each, the 8 power keys and 5 favourites said in words.
  assert.equal(pressed + unsaid.length, 8 * 49);
  assert.equal(unsaid.length, 13);

});

test('a document the build refuses stops the keys with the build\'s sentence', () => {

  const json = JSON.parse(JSON.stringify(threeDevices('Harmony 350')));
  delete json.devices[0].key;
  const unkeyed = recipe.open(json);

  // A recipe error of its own class, which a takeover still assembling its document tells apart and goes on past.
  assert.throws(() => recipe.keys(unkeyed, { device: 'd2' }), (error: unknown) => error instanceof BuildStopsAnswer
    && error.message === 'the keys of a Harmony 350 are read off a build of the document, and the build stops: device LG TV states no device key, which the Harmony 300 and 350 need for every device');

});

test('addDevice puts each device on the first free press, the short presses in place order and then the long ones, and refuses a ninth', () => {

  const reference = h350Test();
  const tv = reference.devices[0]!;
  let document = recipe.create({ name: 'Harmony 350' });

  for (let n = 0; n < 8; n += 1) {
    const device = {
      source: 'library' as const,
      entry: tv.device,
      definition: tv.definition!,
      protocols: reference.protocols ?? [],
    };
    document = recipe.addDevice(document, { name: `TV ${n}`, device }).document;
  }

  assert.deepEqual(document.devices.map((one) => one.key), [
    { place: 0, press: 'short' }, { place: 1, press: 'short' }, { place: 2, press: 'short' }, { place: 3, press: 'short' },
    { place: 0, press: 'long' }, { place: 1, press: 'long' }, { place: 2, press: 'long' }, { place: 3, press: 'long' },
  ]);

  // A key freed by moving its device elsewhere is taken again first.
  const freed = recipe.setDevice(document, 'd2', { deviceKey: 'none' }).document;
  const device = {
    source: 'library' as const,
    entry: tv.device,
    definition: tv.definition!,
    protocols: reference.protocols ?? [],
  };
  const refilled = recipe.addDevice(freed, { name: 'Again', device }).document;
  assert.deepEqual(refilled.devices.at(-1)!.key, { place: 1, press: 'short' });

  assert.throws(() => recipe.addDevice(document, { name: 'Ninth', device }), (error: unknown) => error instanceof recipe.ChangeRefused
    && error.reason === 'over-limit' && /device keys hold 8 devices/.test(error.message));

});

test('setDevice refuses a device key at a place the remote lacks as not on this model, takes 0 to 3 with either press, and the check words a stray place as a device key', () => {

  const document = threeDevices('Harmony 350');

  assert.throws(() => recipe.setDevice(document, 'd1', { deviceKey: { place: 4 } }), (error: unknown) => error instanceof recipe.ChangeRefused
    && error.reason === 'not-on-this-model'
    && error.message === 'a Harmony 350 has device keys at places 0 to 3, and no device key at place 4');
  assert.throws(() => recipe.setDevice(document, 'd1', { deviceKey: { place: -1 } }), (error: unknown) => error instanceof recipe.ChangeRefused
    && error.reason === 'invalid');

  for (const place of [0, 1, 2, 3]) {
    for (const press of ['short', 'long'] as const) {
      const moved = recipe.setDevice(document, 'd1', { deviceKey: { place, press } }).document;
      assert.deepEqual(moved.devices[0]!.key, { place, press });
    }
  }

  // A place 4 opened from a file, which no change makes: the check names it a device key.
  const json = JSON.parse(JSON.stringify(document));
  json.devices[0].key = { place: 4, press: 'short' };
  const messages = recipe.check(recipe.open(json)).map((one) => one.message);
  assert.ok(messages.some((one) => one.includes('LG TV\'s device key is at place 4, and the device keys are at places 0 to 3')), messages.join('\n'));

});
