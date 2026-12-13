/**
 * **A Harmony 600, 650, 665 or 700 document stating Dutch builds the remote's own words in Dutch**, read back off the
 * built file.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The check and the build agree**: a document stating `nl` is listed nothing by the check and built with no word
 *    drawn in English for want of a Dutch one; a language the family has no file for, `fr`, is not built, by the
 *    change, the check and the build alike.
 * 2. **The words drawn are Dutch, and none of the English left**: the menus' titles, a device page's way back, the
 *    firmware's own screens, Help's way out, the delay menu, All Off's offer and the Remote Assistant's title, each as
 *    `dutch.ts` gives it, and the English of the same places absent. The English build of the same document is the
 *    control: it draws the English and none of the Dutch.
 * 3. **The screen an empty activity key opens is still found**, by its place among the firmware's screens and not by
 *    its English words: a reader that looked for "add an Activity on" found nothing in a Dutch build, and composing a
 *    second activity then left a wiring that did not read back. So the document holds two activities.
 * 4. **Every text lies on the screen on each of the four models**, 128 pixels wide: a Dutch word is often wider than the
 *    English it replaces, and wider still in our letters than in Logitech's, which drew "afstandsbediening op uw" in
 *    126 pixels where ours take 143.
 *
 * Each document is the model's test setup cut to its first two activities, `referenceCutTo`, with the Remote Assistant
 * on so its screens are drawn too: the claims are about the remote's own words and not about a setup's.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import '../../../src/support/resources.node.ts';
import { NotBuiltError, parse, recipe, renderVariants, type Container, type Recipe } from '../../../src/node.ts';
import { modeRecords, screenStrings } from '../../../src/internal.ts';
import { FOUR_SLOT_DUTCH } from '../../../src/families/harmony-600-650-700/dutch.ts';
import { FOUR_SLOT_ENGLISH } from '../../../src/families/harmony-600-650-700/english.ts';
import { placeholderMode } from '../../../src/families/harmony-600-650-700/activitykeys.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument } from '../../references/shared.ts';

/** The panel's width, which every text has to end within. */
const SCREEN_WIDTH = 128;

/** Each model's test setup. */
const REFERENCES = ['h600-five', 'h650-test', 'h665-test', 'h700-test-bright'] as const;

/** The test setup of `reference` cut to its first two activities, the Assistant on, in `language` where one is given. */
function documentIn(reference: string, language?: string): Recipe {

  const whole = referenceDocument(reference) as Recipe;
  const first = whole.activities.slice(0, 2).map((one) => one.name);
  const cut = referenceCutTo(whole, first);
  const settings = { ...cut.settings, RemoteAssistant: true };

  return language === undefined ? { ...cut, settings } : { ...cut, settings, language };

}

/** `reference` built from `documentIn`, once a run. */
const builds = new Map<string, Container>();
function built(reference: string, language?: string): Container {

  const key = `${reference} ${language ?? 'en'}`;
  let c = builds.get(key);
  if (c === undefined) {
    c = parse(builtConfiguration(documentIn(reference, language), { builtAt: referenceBuiltAt(reference) }).bytes);
    builds.set(key, c);
  }

  return c;

}

/** The texts a build draws, as decoded off the file. */
function textsOf(c: Container): Set<string> {
  return new Set(screenStrings(c).map((one) => one.text));
}

/**
 * The words each language draws whole at the places the claims name, the two files' own. A device page's "Back" and
 * the firmware screens' "Exit" are left out, since a device's command may be called so too; their Dutch is asked apart.
 */
function wordsOf(words: typeof FOUR_SLOT_ENGLISH): string[] {
  return [
    words.deviceListTitle,
    words.activityMenuTitle,
    words.usbConnected,
    words.lowBattery,
    words.insertBatteries,
    words.updateSuccessful,
    words.terminateEntry,
    words.helpExit,
    words.delayPickerTitle,
    words.delaySetToDefault,
    words.fixNow,
    words.assistantTitle,
  ];
}

test('a document stating Dutch is listed nothing by the check and built with every word in Dutch; one stating French is not built by the change, the check and the build', () => {

  const reference = 'h650-test';
  const document = recipe.open(documentIn(reference, 'nl'));
  assert.deepEqual(recipe.check(document).filter((one) => one.severity === 'error'), []);
  assert.deepEqual(builtConfiguration(documentIn(reference, 'nl'), { builtAt: referenceBuiltAt(reference) }).untranslated, []);

  assert.throws(() => recipe.setLanguage(document, 'fr'), NotBuiltError);
  const french = recipe
    .check(recipe.open(documentIn(reference, 'fr')))
    .filter((one) => one.place.kind === 'document' && /language/.test(one.message));
  assert.ok(french.length > 0);
  assert.deepEqual(french.filter((one) => one.code !== 'not-built' || one.severity !== 'error'), []);
  assert.throws(() => builtConfiguration(documentIn(reference, 'fr'), { builtAt: referenceBuiltAt(reference) }), NotBuiltError);

});

test('the Dutch build draws the Dutch words and none of the English at the same places, and the English build the reverse', () => {

  const nl = textsOf(built('h650-test', 'nl'));
  const en = textsOf(built('h650-test'));

  const dutchWords = wordsOf(FOUR_SLOT_DUTCH);
  const englishWords = wordsOf(FOUR_SLOT_ENGLISH);

  assert.deepEqual(dutchWords.filter((word) => !nl.has(word)), [], 'Dutch words the Dutch build does not draw');
  assert.deepEqual(englishWords.filter((word) => !en.has(word)), [], 'English words the English build does not draw');
  // The ways back and out, whose English a command may be named too, so only the Dutch being drawn says anything.
  assert.ok(nl.has(FOUR_SLOT_DUTCH.devicePageBottom));
  assert.ok(nl.has(FOUR_SLOT_DUTCH.firmwareExit));

  // A word both languages spell alike says nothing either way.
  const own = (words: string[], other: string[]) => words.filter((word) => !other.includes(word));
  assert.deepEqual(own(englishWords, dutchWords).filter((word) => nl.has(word)), [], 'English words the Dutch build draws');
  assert.deepEqual(own(dutchWords, englishWords).filter((word) => en.has(word)), [], 'Dutch words the English build draws');

});

test('the screen an empty activity key opens is found by its place in a Dutch build of two activities, as in the English one', () => {

  const dutch = built('h650-test', 'nl');

  assert.equal(placeholderMode(dutch), 0);
  assert.equal(placeholderMode(built('h650-test')), 0);
  // The control: the screen found draws the Dutch words, so it was not found by the English ones.
  const texts = new Set(screenStrings(dutch)
    .filter((one) => modeRecords(dutch)?.[0]?.pages.some((page) => page.program === one.program) === true)
    .map((one) => one.text));
  assert.ok(texts.has(FOUR_SLOT_DUTCH.addActivityHere[0]));

});

test('every text the Dutch build draws lies on the screen on the Harmony 600, 650, 665 and 700', () => {

  for (const reference of REFERENCES) {

    const c = built(reference, 'nl');
    const off: string[] = [];

    for (const mode of modeRecords(c) ?? []) {
      for (const page of mode?.pages ?? []) {
        renderVariants(c, page.program, 16, (text) => {
          if (text.x < 0 || text.x + text.width > SCREEN_WIDTH) off.push(`x ${text.x} y ${text.y} width ${text.width}`);
        });
      }
    }

    assert.deepEqual(off, [], reference);

  }

});
