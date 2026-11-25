/**
 * **The Harmony 665 as a model of its own in the family of the Harmony 600, 650 and 700**, decision 56: skin 75, with
 * the Harmony 700's face and, in every table that connects a configuration to the firmware, the Harmony 650's values.
 *
 * **What was read, and against what.** Logitech's compile of the bench unit's configuration, `h665_asfound_config`,
 * read with the family's own readers and held against the 650's and the 700's tables:
 *
 * * **The wiring**, `checkWiring`: described as the 665's and rebuilt, it equals the compile byte for byte, 1573 bytes,
 *   64 lists and 6 entries, the event map's base at 14 among them, so the firmware owns fourteen screens at the front of
 *   base slot 6, the 650's, and not the 700's nineteen with its four charging frames and "Please charge your remote".
 *   Built as the 600's, it differs in the parameter block's group 3, the one group the 600 and 650 differ in, which is
 *   the control. Described as the 700's it does not even describe: the 700's catalogue names lists the compile lacks.
 * * **Mode 0's key list**, the table after the end marker: the 650's 162 entries byte for byte, Exit popping back and no
 *   leading entry setting the low battery flag, where the 700's carries one more. So the 665's compile lists the 600's
 *   162 key events in the 600's order, as the 650's and the 700's do.
 * * **The firmware screens**, `describeFirmwareScreens`: fourteen, each one page, with "USB Connected" running lists of
 *   the 650's shapes. The compile is in Dutch, so its own letters are not ours and `checkFirmwareScreens`, which builds
 *   them in the compile's font table, stops at a letter that table does not hold; that is about the language, and a
 *   Harmony 650 compile in another language stops the same way.
 * * **The look of the device pages**: the compile holds the colour look of 2026, the 650's, whole, all eleven of its
 *   pictures, and of the other two looks only the pictures every look shares.
 *
 * One compile of one remote, so a claim about skin 75's configurations rests on a single sample; a second compile of a
 * 665 would be the second. What the remote does with a build of ours is not checked: nothing has been written to one.
 *
 * **What is built from it.** The empty Harmony 665 is the empty Harmony 650 with its own skin, two bytes apart, the
 * version word's low byte and the trailer; a takeover of the 665's compile builds as a 665, skin 75; and the 665 takes
 * ten devices where the 650 and 700 take eight, from the model table, `maxDevices`, through the check and the build.
 *
 * **Our record is left out of every build here**, since it carries the document whole and what is compared here is the
 * configuration the document makes. A build of a 665 carries it otherwise: its application 0.5 is read and found never
 * to reach base slot 0, `tests/firmware/test_base_slot_0_unread.py`, and `ourrecord.test.ts` builds it.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { require_, skipUnless, slow } from '@freeharmony-sdk/lab';
import { proves } from '@freeharmony-sdk/testkit/proof';
import '../../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, devices, finishTakeover, parse, payloadOf, recipe, type Container,
} from '../../../src/node.ts';
import { layOutContainer, takeApart, withWiring } from '../../../src/build.ts';
import {
  FIRMWARE_SCREENS, buildWiring, checkWiring, describeWiring,
} from '../../../src/families/harmony-600-650-700/wiring.ts';
import { modeZeroKeyList } from '../../../src/families/harmony-600-650-700/modezero.ts';
import { describeFirmwareScreens } from '../../../src/families/harmony-600-650-700/firmwarescreens.ts';
import { DEVICE_PAGE_LOOKS, picturesByContent } from '../../../src/families/harmony-600-650-700/chrome.ts';

const BUILT_AT = '2026-11-25T09:00:00';

const containerOf = (name: string): Container => parse(payloadOf(require_(name)));

/** A document built with our record left out, the bytes. */
function built(document: unknown): Uint8Array {

  const result = buildFromRecipe(document, { builtAt: BUILT_AT, record: false });
  assert.equal(result.kind, 'configuration');

  return (result as { bytes: Uint8Array }).bytes;

}

/** How many bytes two files of one length differ in. */
function differing(a: Uint8Array, b: Uint8Array): number {

  assert.equal(a.length, b.length);
  let count = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) count += 1;

  return count;

}

test('Logitech\'s compile of a Harmony 665 carries the 650\'s wiring byte for byte, and built as the 600\'s it differs',
  skipUnless('h665_asfound_config'), () => {

    const c = containerOf('h665_asfound_config');
    assert.equal(c.versionWord! & 0xff, 75);

    const layout = takeApart(c);
    const spec = describeWiring(layout);
    assert.equal(spec.model, 'harmony-665');
    // The event map's base is past the model's own screens, so the compile carries them as every compile does.
    assert.equal(spec.statusScreens, undefined);
    assert.equal(FIRMWARE_SCREENS['harmony-665'].length, 14);
    assert.deepEqual(FIRMWARE_SCREENS['harmony-665'], FIRMWARE_SCREENS['harmony-650']);
    assert.deepEqual(checkWiring(c), { bytes: 1573, lists: 64, entries: 6 });

    // The control: the same description built as the 600's, whose parameter block differs in group 3.
    const as600 = layOutContainer(withWiring(layout, buildWiring({ ...spec, model: 'harmony-600' }))).bytes;
    assert.notEqual(differing(as600, c.blob), 0);

  });

test('Logitech\'s compile of a Harmony 665 holds the 650\'s mode 0 list and fourteen firmware screens of one page each',
  skipUnless('h665_asfound_config'), () => {

    const c = containerOf('h665_asfound_config');
    const layout = takeApart(c);

    assert.deepEqual([...layout.keyTable.bytes], [...modeZeroKeyList('harmony-665')]);
    assert.deepEqual([...modeZeroKeyList('harmony-665')], [...modeZeroKeyList('harmony-650')]);
    // The control: the 700's list has a leading entry the 665's lacks.
    assert.equal(modeZeroKeyList('harmony-700', { variable: 40 }).length, layout.keyTable.bytes.length + 4);

    const described = describeFirmwareScreens(c, layout);
    assert.equal(described.place.screens.length, 14);
    assert.equal(described.spec.wiring.model, 'harmony-665');

  });

test('Logitech\'s compile of a Harmony 665 holds the colour look of 2026 whole, and no other look',
  skipUnless('h665_asfound_config'), () => {

    const pictures = picturesByContent(containerOf('h665_asfound_config'));
    const roles = [
      'single', 'crossed', 'topBar', 'bottomBar', 'cornerPatch', 'rows', 'activitiesFull', 'activitiesSingle',
      'activitiesPatch', 'startup', 'workingSeveral',
    ] as const;
    const held = DEVICE_PAGE_LOOKS.map((look) => ({
      name: look.name,
      held: roles.filter((role) => (pictures.get(look[role])?.length ?? 0) > 0).length,
    }));

    assert.deepEqual(held, [
      { name: 'the colour look of 2026', held: 11 },
      { name: 'the colour look of 2021 and 2023', held: 2 },
      { name: 'the monochrome look', held: 1 },
    ]);
    assert.ok(DEVICE_PAGE_LOOKS[0]!.skins.includes(75));

  });

test('the empty Harmony 665 is the empty Harmony 650 with its own skin, two bytes apart', () => {

  const h665 = built(recipe.create({ name: 'Harmony 665', skin: 75 }));
  const h650 = built(recipe.create({ name: 'Harmony 650', skin: 72 }));

  const c = parse(h665);
  assert.ok(c.allChecksPass);
  assert.equal(c.versionWord! & 0xff, 75);
  assert.equal(describeWiring(takeApart(c)).model, 'harmony-665');
  // The version word's low byte and the trailer.
  assert.equal(differing(h665, h650), 2);

});

test('Logitech\'s compile of a Harmony 665 taken over builds as a Harmony 665, skin 75, with the devices it kept',
  slow(skipUnless('h665_asfound_config')), () => {

    const original = containerOf('h665_asfound_config');
    const takeover = beginTakeover(original);
    const finished = finishTakeover(takeover, {
      model: { name: 'Harmony 665', skin: 75 },
      devices: [],
      activities: [],
    });

    // Every device the compile holds, and the check lists nothing with the record left out.
    assert.equal(takeover.devices.length, 10);
    assert.deepEqual(recipe.check(finished.document, { record: false }), []);

    const c = parse(built(finished.document));
    assert.ok(c.allChecksPass);
    assert.equal(c.versionWord! & 0xff, 75);
    assert.equal(devices(c).length, finished.document.devices.length);
    assert.equal(describeWiring(takeApart(c)).model, 'harmony-665');

  });

/** The Harmony 650 test setup's devices, carried, made `count` long by repeating them under new names. */
function withDevices(name: string, skin: number, count: number): Record<string, unknown> {

  const setup = JSON.parse(readFileSync(new URL('../../references/h650-test.json', import.meta.url), 'utf8')) as {
    devices: Record<string, unknown>[];
  };
  const own = setup.devices.map((one) => {
    const { id: _id, ...rest } = one;
    return rest;
  });
  const devicesOf = Array.from({ length: count }, (_, k) => {
    const one = own[k % own.length]!;
    return k < own.length ? one : { ...one, name: `${String(one['name'])} ${k + 1}` };
  });

  return {
    ...setup,
    model: { name, skin },
    devices: devicesOf,
    activities: [],
  };

}

test('the Harmony 665 takes ten devices and refuses an eleventh, where the 650 and the 700 refuse a ninth', slow(), () => {

  proves(7, ['harmony-665']);

  const overLimit = (document: Record<string, unknown>): string[] => recipe.check(recipe.open(document), { record: false })
    .filter((one) => one.code === 'over-limit')
    .map((one) => one.message);

  const ten = withDevices('Harmony 665', 75, 10);
  assert.deepEqual(overLimit(ten), []);
  assert.equal(devices(parse(built(ten))).length, 10);

  assert.deepEqual(overLimit(withDevices('Harmony 665', 75, 11)), ['a Harmony 665 holds 10 devices, and the document holds 11']);
  assert.throws(() => built(withDevices('Harmony 665', 75, 11)), /this model holds 10/);

  for (const [name, skin] of [['Harmony 650', 72], ['Harmony 700', 66]] as const) {
    assert.deepEqual(overLimit(withDevices(name, skin, 9)), [`a ${name} holds 8 devices, and the document holds 9`]);
    assert.throws(() => built(withDevices(name, skin, 9)), /this model holds 8/);
  }

});
