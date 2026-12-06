/**
 * **A Harmony One that starts with its screen's sounds off**, R47: the setting `screenSounds`, on unless stated.
 *
 * **What the remote does, and why the start decides it.** Every tone the One plays is gated by a byte of the firmware's
 * own data memory, which nothing keeps across a start; Logitech's start list ends by opening that gate, `3F F301`, and
 * writing the configuration's button sound variable 0, which Options' row reads to offer "Turn Screen Sounds Off". The
 * row's own list for off closes the gate, `3F F300`, and writes the variable 1. So a start that does the second instead
 * starts silent, and the row offers to turn the sounds on, `reference/architectures/harmony-one/firmware.md`.
 *
 * **What is claimed.**
 *
 * * **Stated off, the start's last list is the row's off**: the button sound variable written 1 and the gate closed,
 *   the same variable the start writes 0 where the sounds are on; the wiring read back from the built configuration
 *   says the sounds start off, and is the wiring built again from that reading byte for byte, `checkOneWiring`.
 * * **Stated on or not stated, the start is Logitech's**, `3F F301` after the variable written 0, which the reference
 *   builds hold to their fingerprints too, `references.test.ts`.
 * * **The setting round trips**: answered by the toolkit with its default, read back by a takeover and stated in the
 *   document it makes.
 * * **On Logitech's compile, composed onto as a setup is**, `withOneStartSettings` closes the gate in the same number of
 *   bytes, and the wiring still reads back whole.
 * * **A model with no such setting says so**: a Harmony 650 document stating it is refused as a setting the model does
 *   not have, so an application learns from the toolkit's `settings` which models offer it.
 *
 * **The control**: the two starts are not the same list, so a reader that answered on for both would fail the first
 * claim.
 *
 * **Which models**: the Harmony One, arch 12, the only model whose firmware gates its tones this way among those read.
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

test('stated off, the start writes the button sound variable 1 and closes the gate, the row\'s own off, and the wiring reads back whole', () => {

  const on = built(emptyOne());
  const off = built(recipe.setSetting(emptyOne(), 'screenSounds', false).document);

  const [[write, zero], gateOpen] = startSound(on) as [[number, number], [number, number]];
  assert.deepEqual([zero, gateOpen], [0, [0x3f, 0xf301]]);

  // The same variable, written the other value, and the gate closed.
  assert.deepEqual(startSound(off), [[write, 1], [0x3f, 0xf300]]);
  assert.equal(describeOneWiring(takeApart(off)).settings.screenSounds, false);
  assert.equal(describeOneWiring(takeApart(on)).settings.screenSounds, true);
  assert.doesNotThrow(() => checkOneWiring(off));

});

test('the setting is answered on by default, read back by a takeover and stated again', () => {

  // The reference states every setting, so the setting is given back to the family's default first.
  const unstated = recipe.setSetting(emptyOne(), 'screenSounds', 'default').document;
  const answer = recipe.settings(unstated).find((one) => one.name === 'screenSounds');
  assert.deepEqual(answer, {
    name: 'screenSounds',
    value: true,
    isDefault: true,
    default: true,
    takes: { kind: 'yes or no', choices: [true, false] },
    label: 'Screen sounds',
    unit: { kind: 'on or off' },
  });

  const off = built(recipe.setSetting(emptyOne(), 'screenSounds', false).document);
  const takeover = beginTakeover(off);
  assert.equal(takeover.settings?.['screenSounds'], false);

  const finished = finishTakeover(takeover, { model: { name: 'Harmony One', skin: 54 }, devices: [] });
  assert.deepEqual(finished.document.settings, { screenSounds: false });

});

test('on Logitech\'s compile the start is closed in the same number of bytes, and its wiring still reads back whole', skipUnless('harvest_one_two_devices'), () => {

  const theirs = parse(payloadOf(require_('harvest_one_two_devices')));
  const silent = withOneStartSettings(theirs, { screenSounds: false });

  assert.equal(silent.blob.length, theirs.blob.length);
  assert.equal(describeOneWiring(takeApart(silent)).settings.screenSounds, false);
  assert.doesNotThrow(() => checkOneWiring(silent));
  assert.equal(withOneStartSettings(theirs, { screenSounds: true }), theirs);

});

test('a Harmony 650 has no such setting, and says so', () => {

  const h650 = recipe.open(JSON.parse(readFileSync(new URL('../../references/h650-empty.json', import.meta.url), 'utf8')) as Recipe);

  assert.throws(() => recipe.setSetting(h650, 'screenSounds', false), /has no setting screenSounds/);
  assert.equal(recipe.settings(h650).some((one) => one.name === 'screenSounds'), false);

});
