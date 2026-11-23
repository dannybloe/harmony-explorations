/**
 * A device's power keys in device mode pointed at the long press version its configuration holds,
 * `src/edit/longpress.ts`.
 *
 * **What was measured, and where it holds.** Over Logitech's compiles in the lab as Logitech wrote them, none of our
 * edits or builds among them, a long press version is one block with no held block that cycles an ordinary press's
 * frames of its group further, `longPressVersions`. On the Harmony 600, 650 and 700 and on the Harmony One a device's
 * power keys on its device mode screen send the ordinary press in every compile that holds one: 25 keys on the 650's
 * thirteen compiles, 15 on the 700's seven, one on the One's eleven. On the 600's three the one device with a long
 * press version, a PlayStation, switches on with the same code pressed briefly, so its short press is its power on
 * key and nothing is to change. Our own builds point those keys at the long press version already, which the control
 * below holds on the Harmony 650's test setup.
 *
 * **The independent closure is section 309's edit**, made by hand on the bench Harmony 650 and seen to switch the
 * television on: the function's edit of the television's Power On key, applied alone to the configuration that edit
 * was made on, is the configuration read off the remote after it, byte for byte. The function was written from the
 * measurement over the compiles, and the hand edit was made before it.
 *
 * **The cases it leaves are the measurement's other half**: a code a hard key sends is a digit's, a Thomson
 * television's 1 on the Harmony 700 and another's on the One; a code two ordinary presses carry, the PlayStation 3's
 * PowerOn and PS keys and one Mivar television's on, cannot say which is the power command's; and a code the other
 * direction sends as a press, the 600's PlayStation and a Barco projector's, has its short press as that direction's
 * key.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { require_, skipUnless, slow } from '@freeharmony-sdk/lab';
import {
  applyEdits,
  buildFromRecipe,
  EditError,
  longPressVersions,
  parse,
  pointPowerKeysAtLongPress,
  type Container,
} from '../../src/index.ts';
import {
  assertQueueFits,
  assertStateTableConsistent,
  coverage,
  diffRanges,
  roundTrip,
  trailerAgrees,
  TRAILER_CHECKSUM_OFFSET,
} from '../../src/internal.ts';
import '../../src/support/resources.node.ts';

/** Logitech's compiles per model, as Logitech wrote them: every one the lab holds that its readers reach. */
const COMPILES: Readonly<Record<string, readonly string[]>> = {
  'Harmony One': [
    'one_config', 'one_spare_myharmony', 'one_spare_20260830', 'calibration_one', 'calibration_favzero',
    'compiled_protocols', 'compiled_protocols_2', 'compiled_protocols_3', 'harvest_one_families_1',
    'harvest_one_families_2', 'harvest_one_two_devices',
  ],
  'Harmony 600': ['h600_config', 'h600_before_empty', 'calibration_h600'],
  'Harmony 650': [
    'h650_config_region', 'h650_panasonic_config', 'h650_power_hold_compile', 'h650_power_hold_compile_2',
    'h650_start_config', 'h650_options_config', 'h650_sequence_config', 'h650_favourites_config',
    'h650_assistant_off_config', 'h650_tilt_off_config', 'h650_test_config', 'h650_issue36_config',
    'h650_issue8_config',
  ],
  'Harmony 700': [
    'h700_config', 'h700_config_2', 'h700_before_empty', 'h700_power_hold_compile', 'h700_power_hold_compile_2',
    'h700_power_hold_compile_3', 'h700_power_hold_compile_4',
  ],
};

/** The reasons a key is left, with their numbers taken out, so a count is per kind of reason. */
const kindOf = (reason: string): string => reason.replace(/\d+/g, 'N');

/** A configuration with the edits applied, checked as a write checks one, and parsed again. */
function appliedAndChecked(c: Container, where: string): Container {

  const after = parse(applyEdits(c, pointPowerKeysAtLongPress(c).edits).bytes);
  const accounted = coverage(after);

  assert.ok(trailerAgrees(after), `${where} states its own checksum`);
  assert.ok(roundTrip(after).equal, `${where} is reproduced by the emitter`);
  assert.equal(accounted.accounted, accounted.total, `${where}: every byte claimed`);
  assert.equal(accounted.overlaps.length, 0, `${where}: no byte claimed twice`);
  assert.doesNotThrow(() => assertQueueFits(after), `${where} fits the action queue`);
  assert.doesNotThrow(() => assertStateTableConsistent(after), `${where} sizes its state variables`);

  return after;

}

test('over Logitech\'s compiles the power keys send the ordinary press of a long press version on the 650, the 700 and the One, and on the 600 the one such code is the power on key',
  skipUnless(...Object.values(COMPILES).flat()), () => {

    const measured: Record<string, unknown> = {};
    for (const [model, names] of Object.entries(COMPILES)) {
      const tally = { versions: 0, devices: 0, pointed: 0, edits: 0, left: {} as Record<string, number> };
      for (const name of names) {
        const c = parse(require_(name));
        const versions = longPressVersions(c);
        const result = pointPowerKeysAtLongPress(c);
        tally.versions += versions.length;
        tally.devices += new Set(versions.map((one) => one.device)).size;
        tally.pointed += result.pointed.length;
        tally.edits += result.edits.length;
        for (const one of result.left) tally.left[kindOf(one.reason)] = (tally.left[kindOf(one.reason)] ?? 0) + 1;
      }
      measured[model] = tally;
    }

    const TWO_PRESSES = 'N ordinary presses carry its code, so which is the power command\'s cannot be told';
    const OTHER_WAY = 'switching it the other way sends the same code as a press, so its short press is that way\'s power key';
    const HARD_KEY = 'a hard key sends its code, as another command\'s key';
    assert.deepEqual(measured, {
      'Harmony One': { versions: 9, devices: 9, pointed: 1, edits: 1, left: { [OTHER_WAY]: 1, [TWO_PRESSES]: 6, [HARD_KEY]: 1 } },
      'Harmony 600': { versions: 2, devices: 2, pointed: 0, edits: 0, left: { [OTHER_WAY]: 2 } },
      'Harmony 650': { versions: 29, devices: 18, pointed: 25, edits: 25, left: { [TWO_PRESSES]: 4 } },
      'Harmony 700': { versions: 23, devices: 17, pointed: 15, edits: 15, left: { [TWO_PRESSES]: 6, [OTHER_WAY]: 1, [HARD_KEY]: 1 } },
    });

  });

test('the bench 650\'s television: both power keys pointed at the long press versions, one byte each, and the Power On half is section 309\'s hand edit byte for byte',
  skipUnless('h650_panasonic_config', 'h650_seventh_base'), () => {

    const c = parse(require_('h650_panasonic_config'));

    // The reader: the PlayStation 3's switch off, a press its PowerOn and PS keys both carry, and the television's
    // two long press versions, seven frames where its ordinary press holds three.
    assert.deepEqual(longPressVersions(c).map((one) => [one.device, one.direction, one.record, one.frames, one.presses, one.pressFrames, one.otherDirection]), [
      ['PS3', 'off', 34, 36, [0, 28], 1, [58]],
      ['Panasonic_TV', 'on', 10, 7, [7], 3, []],
      ['Panasonic_TV', 'off', 9, 7, [59], 3, []],
    ]);

    const result = pointPowerKeysAtLongPress(c);
    assert.deepEqual(result.pointed, [
      { device: 'Panasonic_TV', group: 1, direction: 'on', page: 230, scan: 2, list: 131, from: 7, to: 10 },
      { device: 'Panasonic_TV', group: 1, direction: 'off', page: 230, scan: 9, list: 3101, from: 59, to: 9 },
    ]);
    assert.deepEqual(result.left.map((one) => [one.device, one.direction, kindOf(one.reason)]), [
      ['PS3', 'off', 'N ordinary presses carry its code, so which is the power command\'s cannot be told'],
    ]);

    // The two record bytes and the trailer's checksum word change, and nothing else.
    const after = appliedAndChecked(c, 'the 650 with its keys pointed');
    const trailer = c.blob.length - TRAILER_CHECKSUM_OFFSET;
    const changed = diffRanges(c.blob, after.blob);
    assert.deepEqual(changed.filter((range) => range.start < trailer), [
      { start: 280567, length: 1 },
      { start: 302497, length: 1 },
    ]);
    assert.ok(changed.every((range) => range.start < trailer || range.start + range.length <= trailer + 2), 'the rest is the checksum word');
    assert.deepEqual([after.blob[280567], after.blob[302497]], [10, 9]);

    // A second run finds every key already pointed and changes nothing.
    const again = pointPowerKeysAtLongPress(after);
    assert.deepEqual([again.edits.length, again.pointed.length], [0, 0]);

    // The Power On edit alone is what the bench 650 held after section 309's write, read off it.
    const onAlone = applyEdits(c, result.edits.filter((one) => one.start === 280567)).bytes;
    assert.deepEqual(diffRanges(onAlone, parse(require_('h650_seventh_base')).blob), []);

  });

test('on the Harmony One the screen key\'s own list calls the send list, and its page and pool copy name two such lists, both left calling the one send changed',
  skipUnless('harvest_one_families_2'), () => {

    const c = parse(require_('harvest_one_families_2'));
    const result = pointPowerKeysAtLongPress(c);

    assert.deepEqual(result.pointed.map((one) => [one.direction, one.page, one.scan, one.list, one.from, one.to]), [
      ['toggle', 124, 52, 498, 7, 1],
    ]);
    assert.deepEqual(result.left, []);

    const after = appliedAndChecked(c, 'the One with its key pointed');
    assert.deepEqual(diffRanges(c.blob, after.blob).length, 2, 'the record byte and the trailer');
    assert.deepEqual(pointPowerKeysAtLongPress(after).edits, []);

  });

test('a configuration whose long press versions have no power key to point changes nothing: the everyday One\'s PlayStation 3',
  skipUnless('one_config'), () => {

    const c = parse(require_('one_config'));
    const result = pointPowerKeysAtLongPress(c);

    assert.equal(longPressVersions(c).length, 1);
    assert.deepEqual([result.edits, result.pointed], [[], []]);
    assert.deepEqual(result.left.map((one) => [one.device, one.direction]), [['PS3', 'off']]);
    assert.deepEqual(diffRanges(c.blob, applyEdits(c, result.edits).bytes), []);

  });

test('our own build of the Harmony 650\'s test setup already points both of the Plasma\'s power keys at its long press versions, so nothing changes',
  slow(), () => {

    const folder = new URL('../references/', import.meta.url);
    const listed = JSON.parse(readFileSync(new URL('references.json', folder), 'utf8')) as { name: string; builtAt: string }[];
    const reference = listed.find((one) => one.name === 'h650-test')!;
    const recipe = JSON.parse(readFileSync(new URL('h650-test.json', folder), 'utf8')) as unknown;
    const account = JSON.parse(readFileSync(new URL('john-doe-account.json', folder), 'utf8')) as never;
    const built = buildFromRecipe(recipe, { builtAt: reference.builtAt, account });
    assert.ok(built.kind === 'configuration', 'a compiled family builds one configuration');
    const c = parse(built.bytes);

    assert.deepEqual(longPressVersions(c).map((one) => [one.device, one.direction, one.frames, one.pressFrames]), [
      ['Plasma', 'on', 7, 3],
      ['Plasma', 'off', 7, 3],
    ]);
    assert.deepEqual(pointPowerKeysAtLongPress(c), { edits: [], pointed: [], left: [] });

  });

test('a family whose configurations were not read for it refuses, and so does a configuration no family serves; the Harmony 880\'s held power has no press to point',
  skipUnless('h350_programmed_config', 'h525_config', 'arch8_config_880'), () => {

    // The Harmony 350's PlayStation has a long press version, and its power key runs the device's power switch.
    const h350 = parse(require_('h350_programmed_config'));
    assert.equal(longPressVersions(h350).length, 1);
    assert.throws(() => pointPowerKeysAtLongPress(h350), (error: unknown) => error instanceof EditError
      && error.message.startsWith('the Harmony 300 and 350: '));

    assert.throws(() => pointPowerKeysAtLongPress(parse(require_('h525_config'))), (error: unknown) => error instanceof EditError
      && error.message.startsWith('architecture 9: '));

    // The 880's Panasonic television sends seven frames held for a second to switch either way, and the
    // configuration holds no ordinary press of either code, so no key of its sends a short press of them.
    const h880 = parse(require_('arch8_config_880'));
    assert.equal(longPressVersions(h880).length, 0);
    assert.throws(() => pointPowerKeysAtLongPress(h880), EditError);

  });
