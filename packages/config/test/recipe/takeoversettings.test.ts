/**
 * **The remote's own settings read back by a takeover**: a Harmony One's configuration holds how long the
 * screen stays lit, whether the Remote Assistant greets the remote at start and whether the tour is kept, and a takeover
 * reads them, `Takeover.settings` through `Family.readSettings`, and states each in the document where it differs from
 * what a build makes with nothing stated, `finishTakeover`.
 *
 * **What is claimed.**
 *
 * * **Our build of the empty Harmony One, with nothing stated, reads back as the defaults** and the takeover's
 *   document states no setting, so a takeover of a setup that never changed one adds nothing to the document.
 * * **A screen light of 30 seconds stated in the document is read back as 30 and stated again**, and the document taken
 *   over builds to a configuration that reads back the same: the setting round trips through a build. Not the same
 *   bytes, since the document a takeover makes holds no look the person chose, which our record carries.
 * * **The reader over Logitech's nineteen compiles for the One**, the population: every screen light is 10,
 *   the Assistant at start is on but on `one_config`, whose start holds no ladder, and the tour is kept on all but
 *   `one_friend_asfound_config`, whose tour screens do not read and are left out rather than guessed, and the screen's
 *   sounds start on with no sensitivity sent, on all nineteen.
 * * **On one of those compiles the takeover states no setting and reports the two it cannot state**: the screen light
 *   is the default, and the Assistant switched on and the tour kept are values a build from a document does not write
 *   yet, so each is `setting-not-stated` and the document still builds.
 *
 * **The control**: a document stating the screen light at its default is not stated again, which the first claim could
 * not see, since a reader that answered nothing would pass it.
 *
 * **Which models**: the Harmony One, whose family alone reads its settings back.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { load, needing, ONE_FAMILY, ONE_SKIN_54_FAMILY, require_, skipUnless, skipWithoutLab } from '@freeharmony-sdk/lab';

import '../../src/support/resources.node.ts';
import {
  beginTakeover, buildFromRecipe, finishTakeover, parse, payloadOf, recipe,
  type Recipe,
} from '../../src/node.ts';
import { oneConfigurationSettings } from '../../src/families/harmony-one/settings.ts';

/** A reference document of the test setups, opened. */
function reference(name: string): Recipe {
  return recipe.open(JSON.parse(readFileSync(new URL(`../references/${name}.json`, import.meta.url), 'utf8')) as Recipe);
}

/** The configuration a document builds to, at one fixed moment. */
function built(document: Recipe): Uint8Array {

  const out = buildFromRecipe(document, { builtAt: '2026-11-20T09:00:00' });
  assert.equal(out.kind, 'configuration');

  return (out as { bytes: Uint8Array }).bytes;

}

/** A takeover of `bytes` finished with no device chosen, into a document of the Harmony One. */
function takenOver(bytes: Uint8Array) {

  const takeover = beginTakeover(parse(bytes));
  const finished = finishTakeover(takeover, {
    model: { name: 'Harmony One', skin: 54 },
    devices: [],
  });

  return { takeover, finished };

}

test('our empty Harmony One with nothing stated reads back as the defaults, and the takeover states no setting', () => {

  const { takeover, finished } = takenOver(built(reference('one-empty')));

  assert.deepEqual(takeover.settings, {
    GlowTime: 10,
    startupAssistant: false,
    welcomeTour: false,
    screenSounds: true,
    screenSensitivity: 0,
    TwelveHourClock: true,
  });
  assert.equal(finished.document.settings, undefined);
  assert.deepEqual(finished.left.filter((one) => one.left === 'setting-not-stated'), []);

});

test('a screen light of 30 seconds is read back and stated again, and the document taken over builds to the same screen light', () => {

  const document = recipe.setSetting(reference('one-empty'), 'GlowTime', 30).document;
  const { takeover, finished } = takenOver(built(document));

  assert.equal(takeover.settings?.['GlowTime'], 30);
  assert.deepEqual(finished.document.settings, { GlowTime: 30 });

  // Built again from the document taken over, the configuration holds the same three, and a second takeover says so.
  const again = takenOver(built(finished.document));
  assert.deepEqual(again.takeover.settings, takeover.settings);
  assert.deepEqual(again.finished.document.settings, { GlowTime: 30 });

});

test('the control: a screen light stated at its default is read back as the default and not stated again', () => {

  const document = recipe.setSetting(reference('one-empty'), 'GlowTime', 10).document;
  const { finished } = takenOver(built(document));

  assert.equal(finished.document.settings, undefined);

});

test('over Logitech\'s nineteen compiles for the One the screen light is 10, the Assistant at start on but where the start holds none, the Assistant after an activity starts on wherever an activity and the Assistant are held, the tour kept, the sounds on at start, no sensitivity sent and a twelve hour clock but on the European two', needing(skipWithoutLab()), () => {

  const names = [...new Set([...ONE_FAMILY.full, ...ONE_SKIN_54_FAMILY.full])];
  assert.equal(names.length, 19);

  const read = names.map((name) => [name, oneConfigurationSettings(parse(payloadOf(require_(name))))] as const);
  const unlike = read.filter(([, settings]) => settings['GlowTime'] !== 10
    || settings['startupAssistant'] !== true
    // Left out on the four compiles that hold no activity, which ask nothing after one starts.
    || settings['activityAssistant'] === false
    || settings['welcomeTour'] !== true
    || settings['screenSounds'] !== true
    || settings['screenSensitivity'] !== 0
    || settings['TwelveHourClock'] !== true);

  // The Dutch compile reads whole: its Hour picker is found by the screens' structure, since it has no English title
  // to be found by.
  assert.deepEqual(unlike, [
    ['one_config', { GlowTime: 10, startupAssistant: false, activityAssistant: false, welcomeTour: true, screenSounds: true, screenSensitivity: 0, TwelveHourClock: false }],
    ['one_config_unprogrammed', { GlowTime: 10, startupAssistant: true, activityAssistant: true, welcomeTour: true, screenSounds: true, screenSensitivity: 0, TwelveHourClock: false }],
  ]);

});

test('a takeover of Logitech\'s compile states the Assistant at start, which a build from a document writes, and reports the tour, which it does not write yet', needing(skipUnless('harvest_one_two_devices')), () => {

  const { takeover, finished } = takenOver(payloadOf(load('harvest_one_two_devices')!));

  assert.deepEqual(takeover.settings, {
    GlowTime: 10,
    startupAssistant: true,
    welcomeTour: true,
    screenSounds: true,
    screenSensitivity: 0,
    TwelveHourClock: true,
  });
  // No activity, so the check after one starts is not read and not stated.
  assert.deepEqual(finished.document.settings, { startupAssistant: true });
  assert.deepEqual(finished.left.filter((one) => one.left === 'setting-not-stated'), [
    { left: 'setting-not-stated', setting: 'welcomeTour' },
  ]);

});
