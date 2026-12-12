/**
 * **A Harmony One document stating Dutch builds the remote's own words in Dutch**, read back off the built file.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The check and the build agree**: a document stating `nl` is listed nothing by the check and built with no word
 *    drawn in English for want of a Dutch one; a language the family has no file for, `fr`, is not built, by the
 *    change, the check and the build alike, since every word a One shows comes from its configuration.
 * 2. **The words drawn are Dutch, and none of the English left**: the menus' titles, the keys below the screen, Options,
 *    the pickers, a status screen, the page count's word and the start up title, each as `dutch.ts` gives it, and the
 *    English of the same places absent. The English build of the same document is the control: it draws the English
 *    and none of the Dutch.
 * 3. **Every text lies on the screen**: a Dutch word is often wider than the English it replaces, and a centred text
 *    wider than the screen starts at a wrapped place rather than being refused, which this caught once.
 *
 * The document is the test setup cut to TV kijken, `referenceCutTo`, the claims being about the remote's own words and
 * not about a setup's.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import '../../../src/support/resources.node.ts';
import { NotBuiltError, parse, recipe, renderVariants, type Container, type Recipe } from '../../../src/node.ts';
import { modeRecords, screenStrings } from '../../../src/internal.ts';
import { ONE_DUTCH } from '../../../src/families/harmony-one/dutch.ts';
import { ONE_ENGLISH } from '../../../src/families/harmony-one/english.ts';
import { builtConfiguration } from '../../references/built.ts';
import { referenceBuiltAt, referenceCutTo, referenceDocument } from '../../references/shared.ts';

/** The panel's width, which every text has to end within. */
const SCREEN_WIDTH = 176;

const BUILT_AT = referenceBuiltAt('one-test');

/** The test setup cut to TV kijken, in `language` where one is given. */
function documentIn(language?: string): Recipe {

  const cut = referenceCutTo(referenceDocument('one-test') as Recipe, ['TV kijken']);

  return language === undefined ? cut : { ...cut, language };

}

/** The texts a build draws, as decoded off the file. */
function textsOf(c: Container): Set<string> {
  return new Set(screenStrings(c).map((one) => one.text));
}

/** The words each language draws at the places the claims name, the two files' own. */
function wordsOf(words: typeof ONE_ENGLISH): string[] {
  return [
    words.activityMenuTitle,
    words.optionsKey,
    words.devicesKey,
    words.activitiesKey,
    words.dateAndTime,
    words.pages,
    words.monthTitle,
    ...words.months,
    ...(words.statusLines[26] as readonly string[]),
    `${words.starting} TV kijken`,
  ];
}

let dutchOnce: Container | undefined;
let englishOnce: Container | undefined;

const dutch = (): Container => (dutchOnce ??= parse(builtConfiguration(documentIn('nl'), { builtAt: BUILT_AT }).bytes));
const english = (): Container => (englishOnce ??= parse(builtConfiguration(documentIn(), { builtAt: BUILT_AT }).bytes));

test('a document stating Dutch is listed nothing by the check and built with every word in Dutch; one stating French is not built by the change, the check and the build', () => {

  const document = recipe.open(documentIn('nl'));
  assert.deepEqual(recipe.check(document).filter((one) => one.severity === 'error'), []);
  assert.deepEqual(builtConfiguration(documentIn('nl'), { builtAt: BUILT_AT }).untranslated, []);

  const whole = { kind: 'document' };
  assert.throws(() => recipe.setLanguage(document, 'fr'), NotBuiltError);
  // Two sentences, the list the language is held to and the field the build does not read, and both not built.
  const french = recipe
    .check(recipe.open(documentIn('fr')))
    .filter((one) => one.place.kind === 'document' && /language/.test(one.message));
  assert.ok(french.length > 0);
  assert.deepEqual(french.filter((one) => one.code !== 'not-built' || one.severity !== 'error'), []);
  assert.deepEqual(french[0]?.place, whole);
  assert.throws(() => builtConfiguration(documentIn('fr'), { builtAt: BUILT_AT }), NotBuiltError);

});

test('the Dutch build draws the Dutch words and none of the English at the same places, and the English build the reverse', () => {

  const nl = textsOf(dutch());
  const en = textsOf(english());

  const dutchWords = wordsOf(ONE_DUTCH);
  const englishWords = wordsOf(ONE_ENGLISH);

  assert.deepEqual(dutchWords.filter((word) => !nl.has(word)), [], 'Dutch words the Dutch build does not draw');
  // The settings pickers' way back, whose English a device's command is named too, so only its presence says anything.
  assert.ok(nl.has(ONE_DUTCH.back));
  assert.deepEqual(englishWords.filter((word) => !en.has(word)), [], 'English words the English build does not draw');

  // A word both languages spell alike, such as "december" or "Configuratie", says nothing either way.
  const own = (words: string[], other: string[]) => words.filter((word) => !other.includes(word));
  assert.deepEqual(own(englishWords, dutchWords).filter((word) => nl.has(word)), [], 'English words the Dutch build draws');
  assert.deepEqual(own(dutchWords, englishWords).filter((word) => en.has(word)), [], 'Dutch words the English build draws');

});

test('every text the Dutch build draws lies on the screen', () => {

  const c = dutch();
  const off: string[] = [];

  for (const mode of modeRecords(c) ?? []) {
    for (const page of mode?.pages ?? []) {
      renderVariants(c, page.program, 16, (text) => {
        if (text.x + text.width > SCREEN_WIDTH) off.push(`x ${text.x} y ${text.y} width ${text.width}`);
      });
    }
  }

  assert.deepEqual(off, []);

});
