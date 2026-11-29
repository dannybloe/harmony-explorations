/**
 * **A Harmony One that starts with its touch panel at a sensitivity the document states**, R47: the setting
 * `screenSensitivity`, 0 for none sent, the default, and 1 to 5 for Options' Very Low to Very High.
 *
 * **What the remote does.** Options' picker sends the panel's device a level with one instruction, `3F F5vv`, five
 * values from Very Low to Very High, and keeps no record of it in the configuration; the firmware keeps the last level
 * sent in its data memory until the next start, and reads the device's own word at start before any instruction of the
 * configuration runs, `reference/architectures/harmony-one/firmware.md`. So a start list that sends one level sets the
 * panel at every start, with the device's other bits as it holds them. No compile of Logitech's sends one at start.
 *
 * **What is claimed.**
 *
 * * **Stated, the start's last list ends with the picker's instruction for that level**, after the sounds' two, and
 *   the wiring read back from the built configuration says so, and is the wiring built again from that reading byte
 *   for byte, `checkOneWiring`.
 * * **The five values are the ones Logitech's picker sends**: every `3F F5vv` of a compile of theirs, read off its
 *   lists, is one of the five, each sent by two lists, and the order from Very Low to Very High is the one the fixed
 *   screens' build holds to their compiles byte for byte, `onefixedscreens.test.ts`.
 * * **Not stated, nothing is sent**, the start as Logitech's, which the references hold to their fingerprints.
 * * **The setting round trips**: read back as the level and stated again by a takeover.
 * * **Composed onto Logitech's compile** the level is one instruction more in the start's last list, and its wiring
 *   still reads back whole.
 * * **A model with no such setting says so**: a Harmony 650 document stating it is refused.
 *
 * **The control**: a value the start sends that no level of the picker sends is not read back as a level, so the
 * reader cannot answer a level for any byte it meets.
 *
 * **Which models**: the Harmony One, arch 12, the only model with a touch panel among those whose firmware is read.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { require_, skipUnless } from '@freeharmony-sdk/lab';

import '../../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, finishTakeover, parse, payloadOf, recipe,
  type Container, type Recipe,
} from '../../../src/node.ts';
import { takeApart } from '../../../src/build.ts';
import { checkOneWiring, describeOneWiring, withOneStartSettings } from '../../../src/families/harmony-one/wiring.ts';
import { oneConfigurationSettings } from '../../../src/families/harmony-one/settings.ts';

/** The empty Harmony One's reference document, opened. */
function emptyOne(): Recipe {
  return recipe.open(JSON.parse(readFileSync(new URL('../../references/one-empty.json', import.meta.url), 'utf8')) as Recipe);
}

/** The configuration a document builds to, at one fixed moment. */
function built(document: Recipe): Container {

  const out = buildFromRecipe(document, { builtAt: '2026-11-20T09:00:00' });
  assert.equal(out.kind, 'configuration');

  return parse((out as { bytes: Uint8Array }).bytes);

}

/** The start's last list, `boot.sound`, as opcodes and operands. */
function startSound(c: Container): [number, number][] {

  const index = describeOneWiring(takeApart(c)).lists['boot.sound'];
  assert.ok(index !== undefined, 'the wiring names the start\'s last list');

  return (c.actionLists()?.[index] ?? []).map((one) => [one.opcode, one.operand]);

}

test('stated Very High, the start\'s last list sends the picker\'s 3F F507 after the sounds\' two, and the wiring reads back whole', () => {

  const c = built(recipe.setSetting(emptyOne(), 'screenSensitivity', 5).document);

  assert.deepEqual(startSound(c).slice(1), [[0x3f, 0xf301], [0x3f, 0xf507]]);
  assert.equal(describeOneWiring(takeApart(c)).settings.screenSensitivity, 0x07);
  assert.doesNotThrow(() => checkOneWiring(c));
  assert.equal(oneConfigurationSettings(c)['screenSensitivity'], 5);

});

test('not stated, the start sends no level, as Logitech\'s', () => {

  const c = built(recipe.setSetting(emptyOne(), 'screenSensitivity', 'default').document);

  assert.equal(startSound(c).length, 2);
  assert.equal(describeOneWiring(takeApart(c)).settings.screenSensitivity, undefined);
  assert.equal(oneConfigurationSettings(c)['screenSensitivity'], 0);

});

test('every level Logitech\'s picker sends is one of the five, each sent by two of its lists', skipUnless('harvest_one_two_devices'), () => {

  const theirs = parse(payloadOf(require_('harvest_one_two_devices')));
  const sent = new Map<number, number>();
  for (const list of theirs.actionLists() ?? []) {
    for (const one of list) {
      if (one.opcode === 0x3f && (one.operand & 0xff00) === 0xf500) sent.set(one.operand & 0xff, (sent.get(one.operand & 0xff) ?? 0) + 1);
    }
  }

  assert.deepEqual([...sent].sort((a, b) => a[0] - b[0]), [[0x00, 2], [0x04, 2], [0x07, 2], [0x08, 2], [0x0c, 2]]);

});

test('read back as the level and stated again by a takeover', () => {

  const c = built(recipe.setSetting(emptyOne(), 'screenSensitivity', 1).document);
  const takeover = beginTakeover(c);
  assert.equal(takeover.settings?.['screenSensitivity'], 1);

  const finished = finishTakeover(takeover, { model: { name: 'Harmony One', skin: 54 }, devices: [] });
  assert.deepEqual(finished.document.settings, { screenSensitivity: 1 });

});

test('composed onto Logitech\'s compile the level is one instruction more, and its wiring still reads back whole', skipUnless('harvest_one_two_devices'), () => {

  const theirs = parse(payloadOf(require_('harvest_one_two_devices')));
  const sent = withOneStartSettings(theirs, { screenSounds: true, screenSensitivity: 0x0c });

  assert.equal(sent.blob.length, theirs.blob.length + 3);
  assert.deepEqual(startSound(sent).slice(1), [[0x3f, 0xf301], [0x3f, 0xf50c]]);
  assert.doesNotThrow(() => checkOneWiring(sent));

});

test('the control: a value no level sends is not read back as a level', skipUnless('harvest_one_two_devices'), () => {

  const theirs = parse(payloadOf(require_('harvest_one_two_devices')));
  const odd = withOneStartSettings(theirs, { screenSounds: true, screenSensitivity: 0x01 });

  assert.equal(describeOneWiring(takeApart(odd)).settings.screenSensitivity, 0x01);
  assert.equal(oneConfigurationSettings(odd)['screenSensitivity'], undefined);

});

test('a Harmony 650 has no such setting, and says so', () => {

  const h650 = recipe.open(JSON.parse(readFileSync(new URL('../../references/h650-empty.json', import.meta.url), 'utf8')) as Recipe);

  assert.throws(() => recipe.setSetting(h650, 'screenSensitivity', 3), /has no setting screenSensitivity/);

});
