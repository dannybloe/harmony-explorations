/**
 * **The Harmony One's language file holds exactly the words the family's builders ask**, decision 49: the remote's own
 * words a build draws come from a file per language, `families/harmony-one/words.ts` for the shape and `english.ts`
 * for the English, and the builders state none themselves: no reader finds a screen by one of them,
 * `onereadersbystructure.test.ts`, so every word the remote draws is translated.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **The file and the builders agree both ways.** Every member the family's modules read off `ONE_WORDS` is a key of
 *    the English file, and every key of the English file is read by some module: a key a builder asks that the file
 *    lacks would build undefined onto a screen, and a key nothing asks is a word a translator would translate for
 *    nothing. The members are found with the compiler's parser, `keysAsked`, whose control is the Harmony 600, 650
 *    and 700's test, `test/families/harmony-600-650-700/words.test.ts`, and here a module that asks one and names one
 *    in a string.
 * 2. **English holds every key and every other language the family lists only keys of English**: a second language
 *    is a file of the same shape, whole or in part, and a word it lacks is drawn in English and reported,
 *    `test/families/language.test.ts`.
 * 3. **The languages listed are the files held**, English alone today, and outside every build the words the
 *    builders ask are English.
 * 4. **Every word is in Latin letters**, the only languages decision 49 takes.
 *
 * That moving the words changed no byte is the references' fingerprints, `test/recipe/references.test.ts`, which the
 * empty Harmony One and the test setup hold to their builds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { ONE_ENGLISH } from '../../../src/families/harmony-one/english.ts';
import { ONE_LANGUAGES, ONE_WORDS, oneLanguages, type OneWords } from '../../../src/families/harmony-one/words.ts';
import { inLatinLetters, keysAsked, keysAskedIn, textsOf } from '../languagefile.ts';

const FAMILY = fileURLToPath(new URL('../../../src/families/harmony-one/', import.meta.url));
const ASKED = keysAskedIn(FAMILY, 'ONE_WORDS', ['words.ts', 'english.ts']);

test('every word the builders ask is in the English file, and every word the file holds is asked', () => {

  const keys = Object.keys(ONE_ENGLISH).sort();
  const asked = [...ASKED.keys()].sort();

  assert.deepEqual(asked.filter((key) => !keys.includes(key)), [], 'asked by the builders and not in the file');
  assert.deepEqual(keys.filter((key) => !asked.includes(key)), [], 'in the file and asked by no builder');
  assert.equal(asked.length, 82);

});

test('the control: a word named in a string is not a word asked', () => {

  const source = 'const ok = ONE_WORDS.ok;\nconst said = \'ONE_WORDS.back\';';

  assert.deepEqual(keysAsked(source, 'ONE_WORDS'), ['ok']);

});

test('English holds every key, every other language the family lists only keys of English, and the words answer English where no build speaks another', () => {

  const keys = Object.keys(ONE_ENGLISH).sort();
  assert.deepEqual(Object.keys(ONE_LANGUAGES['en']!).sort(), keys);
  for (const [language, words] of Object.entries(ONE_LANGUAGES)) {
    assert.deepEqual(Object.keys(words).filter((key) => !keys.includes(key)), [], language);
  }

  // The languages listed for a document to state, English first; and the words, outside every build, English.
  assert.deepEqual(oneLanguages(), ['en']);
  assert.deepEqual(keys.filter((key) => ONE_WORDS[key as keyof OneWords] !== ONE_ENGLISH[key as keyof OneWords]), []);
  assert.notEqual(ONE_WORDS, ONE_ENGLISH);

});

test('every word of every language is in Latin letters', () => {

  for (const [language, words] of Object.entries(ONE_LANGUAGES)) {
    const texts = textsOf(words);
    assert.ok(texts.length > 0, language);
    assert.deepEqual(texts.filter((text) => !inLatinLetters(text)), [], language);
  }

});
