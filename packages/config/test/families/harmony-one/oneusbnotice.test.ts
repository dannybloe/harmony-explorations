/**
 * **The Harmony One shows that it is being written**: USB Connected, the screen the cable brings up and the one the
 * remote keeps through a write, since its firmware draws nothing then, tells a person not to unplug the remote while a
 * setup is written, two lines under its own, `OneChoices.usbNotice`.
 *
 * **What is claimed.**
 *
 * 1. **A configuration of ours draws the notice**, read off the built file: USB Connected, mode 1, draws "USB Connected"
 *    and under it the notice's two lines, centred, on the empty One and on a setup composed onto it, whose builders read
 *    the notice off the donor and draw it again.
 * 2. **The choice off draws the one line**, as Logitech's compiles do, and the description of the firmware screens says
 *    which a configuration holds, read off the configuration a setup is composed onto, before its letters are blended.
 * 3. **The check and the build agree**: a document stating the choice either way is listed for nothing, and builds.
 *
 * **What is not claimed.** That the screen and its light stay on through a whole write: nothing here has been written
 * to a unit. Logitech's compiles still rebuilding byte for byte through the same builder is
 * `onefirmwarescreens.test.ts`'.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import '../../../src/support/resources.node.ts';
import { parse, type Container, type Recipe } from '../../../src/node.ts';
import { modeRecords, screenStrings } from '../../../src/internal.ts';
import { takeApart } from '../../../src/build.ts';
import { describeOneFirmwareScreens } from '../../../src/families/harmony-one/firmwarescreens.ts';
import { ONE_ENGLISH } from '../../../src/families/harmony-one/english.ts';
import { ONE_CHOICES } from '../../../src/families/harmony-one/choices.ts';
import { buildEmptyOneConfiguration } from '../../../src/families/harmony-one/empty.ts';
import * as recipe from '../../../src/recipe/toolkit.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument } from '../../references/shared.ts';

type Json = Record<string, any>;

/** USB Connected's mode, the second of the firmware screens on every configuration of the One. */
const USB_CONNECTED = 1;

/** `json` with the notice stated on or off. */
function stating(json: Json, on: boolean): Json {
  return { ...json, choices: { ...json.choices, usbNotice: on } };
}

/** The configuration a document builds at its reference setup's moment, our record left out. */
function configuration(json: Json, reference: string): Container {
  return parse(builtConfiguration(json, { builtAt: referenceBuiltAt(reference), record: false }).bytes);
}

/** The texts USB Connected's page draws, top to bottom, each with the height it is drawn at. */
function usbConnectedTexts(c: Container): { text: string; y: number }[] {

  const page = modeRecords(c)?.[USB_CONNECTED]?.pages[0];
  assert.ok(page !== undefined, 'mode 1 has a page');

  return screenStrings(c)
    .filter((one) => one.program === page.program)
    .sort((a, b) => a.y - b.y)
    .map((one) => ({ text: one.text, y: one.y }));

}

const NOTICE = ONE_ENGLISH.usbNotice;

test('the empty Harmony One draws the notice under USB Connected, and with the choice off the one line Logitech\'s compiles draw', () => {

  const empty = referenceDocument('one-empty') as Json;
  const on = configuration(stating(empty, true), 'one-empty');
  const off = configuration(stating(empty, false), 'one-empty');

  assert.deepEqual(usbConnectedTexts(on), [
    { text: 'USB Connected', y: 168 },
    { text: NOTICE[0], y: 184 },
    { text: NOTICE[1], y: 196 },
  ]);
  assert.deepEqual(usbConnectedTexts(off), [{ text: 'USB Connected', y: 168 }]);

  // The rest of the configuration is the same: the notice's two inline texts, a draw and its codes each, and nothing
  // else.
  assert.equal(on.blob.length - off.blob.length, NOTICE.reduce((sum, line) => sum + 3 + line.length + 1, 0));
  assert.deepEqual(on.actionLists(), off.actionLists());

});

test('the description of the firmware screens reads which of the two a configuration holds, on the configuration a setup is composed onto', () => {

  // Unblended, as the composed path's builders read it: the finished file's letters are blended into the colours
  // under them, which gives one role several fonts that no description of a screen set takes.
  for (const usbNotice of [true, false]) {
    const c = parse(buildEmptyOneConfiguration({
      skin: 54,
      builtAt: referenceBuiltAt('one-empty'),
      blend: false,
      choices: { ...ONE_CHOICES, usbNotice },
    }).bytes);
    assert.equal(describeOneFirmwareScreens(c, takeApart(c)).spec.usbNotice, usbNotice ? true : undefined);
  }

});

test('a setup composed onto the empty One keeps the notice, its builders reading it off the donor, and the check lists nothing for the choice either way', () => {

  const cut = referenceCutTo(referenceDocument('one-test') as Recipe, ['Muziek']) as Json;

  for (const on of [true, false]) {
    const json = stating(cut, on);
    assert.deepEqual(recipe.check(recipe.open(json)), [], `the check, the notice ${on ? 'on' : 'off'}`);
    const texts = usbConnectedTexts(configuration(json, 'one-test')).map((one) => one.text);
    assert.deepEqual(texts, on ? ['USB Connected', ...NOTICE] : ['USB Connected']);
  }

});
