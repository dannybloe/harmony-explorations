/**
 * **The Harmony 600, 650 and 700's language file holds exactly the words the family's builders ask**, decision 49:
 * the remote's own words a build draws come from a file per language, `families/harmony-600-650-700/words.ts` for the
 * shape and `english.ts` for the English, and the builders state none themselves.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The file and the builders agree both ways.** Every member the family's modules read off `FOUR_SLOT_WORDS` is a
 *    key of the English file, and every key of the English file is read by some module: a key a builder asks that the
 *    file lacks would build undefined onto a screen, and a key nothing asks is a word a translator would translate
 *    for nothing. The members are found with the compiler's parser, `keysAsked`, so a comment naming one is not
 *    counted, and the control feeds it a module that asks two and mentions a third in a comment.
 * 2. **Every language the family lists has the English file's keys**, so a second language is a file of the same
 *    shape; the type holds that already, and this holds the table to it at run time too.
 * 3. **A language the family has no file for is refused by name**, and English is the file the builders draw.
 * 4. **Every word is in Latin letters**, the only languages decision 49 takes, with the control that a word in
 *    another script is caught.
 *
 * That moving the words changed no byte is the references' fingerprints, `test/recipe/references.test.ts`, which every
 * Harmony 600, 650 and 700 reference holds to its build.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { FOUR_SLOT_ENGLISH } from '../../../src/families/harmony-600-650-700/english.ts';
import { FOUR_SLOT_LANGUAGES, FOUR_SLOT_WORDS, fourSlotWords } from '../../../src/families/harmony-600-650-700/words.ts';
import { ComposeError } from '../../../src/support/refusal.ts';
import { inLatinLetters, keysAsked, keysAskedIn, textsOf } from '../languagefile.ts';

const FAMILY = fileURLToPath(new URL('../../../src/families/harmony-600-650-700/', import.meta.url));
const ASKED = keysAskedIn(FAMILY, 'FOUR_SLOT_WORDS', ['words.ts', 'english.ts']);

test('every word the builders ask is in the English file, and every word the file holds is asked', () => {

  const keys = Object.keys(FOUR_SLOT_ENGLISH).sort();
  const asked = [...ASKED.keys()].sort();

  assert.deepEqual(asked.filter((key) => !keys.includes(key)), [], 'asked by the builders and not in the file');
  assert.deepEqual(keys.filter((key) => !asked.includes(key)), [], 'in the file and asked by no builder');
  assert.equal(asked.length, 23);

});

test('the control: the reader of what is asked finds members read in code and not a name in a comment', () => {

  const source = [
    '// FOUR_SLOT_WORDS.offTitle is named here and not read',
    'const back = FOUR_SLOT_WORDS.devicePageBottom;',
    'const title = FOUR_SLOT_WORDS.startupTitle(name);',
    'const other = OTHER_WORDS.firmwareExit;',
  ].join('\n');

  assert.deepEqual(keysAsked(source, 'FOUR_SLOT_WORDS'), ['devicePageBottom', 'startupTitle']);

});

test('every language the family lists holds the English file\'s keys, and English is the words the builders draw', () => {

  const keys = Object.keys(FOUR_SLOT_ENGLISH).sort();
  for (const [language, words] of Object.entries(FOUR_SLOT_LANGUAGES)) {
    assert.deepEqual(Object.keys(words).sort(), keys, language);
  }

  assert.equal(fourSlotWords('en'), FOUR_SLOT_ENGLISH);
  assert.equal(FOUR_SLOT_WORDS, FOUR_SLOT_ENGLISH);
  assert.throws(() => fourSlotWords('xx'), ComposeError);

});

test('every word of every language is in Latin letters, and the control catches one that is not', () => {

  for (const [language, words] of Object.entries(FOUR_SLOT_LANGUAGES)) {
    const texts = textsOf(words);
    assert.ok(texts.length > 0, language);
    assert.deepEqual(texts.filter((text) => !inLatinLetters(text)), [], language);
  }

  assert.equal(inLatinLetters('Één regel, ça va: 2!'), true);
  assert.equal(inLatinLetters('Запуск'), false);

});
