/**
 * **The document's language handed down to the builders, and a word a language's file lacks drawn in English and
 * reported**, so the remote's own words show in the chosen language, `src/shared/language.ts`.
 *
 * **The claims, and why each is believed.**
 *
 * 1. **A family's words answer in the language spoken at the moment they are asked**: English outside every build, a
 *    language's own word inside `speaking`, and the English word where its file lacks one, which a build collecting
 *    them is told once, and a build inside another hands on. A table made once per language answers one object within
 *    a language, so steps told apart by identity stay one, and its words are told again each time it is asked.
 * 2. **No module of the two screen families reads a word when it loads**, since that word would be English whatever
 *    a document states. Found with the compiler's parser, `wordsReadAtLoad`, whose control is a source that reads one
 *    at load and one inside a function.
 * 3. **A document in a language its family lists builds in that language**: on the Harmony One and on the Harmony 650,
 *    a test language entered for the test with two words is listed by the model's capabilities, taken by the check and
 *    built; the configuration draws those two words where the English build draws the English ones, and draws the
 *    English ones no more; every other word is drawn in English, and the build names each such word it asked, the two
 *    given among none of them. The same document in a language no file holds is refused by the check and not built,
 *    the control that the test language's file is what lets it through.
 * 4. **A document in English builds byte for byte as before**: the references' fingerprints,
 *    `test/recipe/references.test.ts`, and here the same document stating English and stating none.
 * 5. **A language's letters beyond ASCII are spelled**: its words are counted with the document's texts for the
 *    letters a configuration's font table spells, `drawnLetters`, the empty document's build included.
 * 6. **Every word of every language a family lists fits its place**: each listed language builds the family's
 *    empty document, and in the slow tier its test setup, with every text the screens draw inside the screen, read off
 *    the rendering of every variant of every page, `renderVariants`. The languages are the FHSDK's own files, decision
 *    49, so this is held by a test over the files and not by the check on a document. A word too wide for its place
 *    fails in one of two ways, both measured with a word of forty W's put in each word's place on the two empty
 *    documents: the build stops on the place's own refusal, on 1 of the Harmony 650's 43 words held as one string and
 *    10 of the Harmony One's 39, or it builds and the word runs past the screen's edge, on 10 and 9; the controls are
 *    one of each. English draws nothing past the edge on the empty documents and the test setups of the One, 600,
 *    650 and 700. Words neither build draws, the help's, the delay menu's and the Assistant's on an empty document,
 *    are judged only where the test setup draws them.
 *
 * The test words are this test's own, in ASCII, and no translation of anybody's. Scope: the Harmony One and the Harmony
 * 600, 650 and 700, the two families that draw their own words; the 650's empty configuration stands for its family.
 * No remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { slow } from '@freeharmony-sdk/lab';

import { buildFromRecipe, capabilitiesOf, NotBuiltError, recipe } from '../../src/node.ts';
import { parse, type Container } from '../../src/container/gspm.ts';
import { modePages, modeRecords } from '../../src/container/sections.ts';
import { blankScreen, renderVariants } from '../../src/screens/render.ts';
import { screenProgram } from '../../src/screens/screen.ts';
import { characterMap, decode } from '../../src/screens/text.ts';
import { textGlyphs } from '../../src/shared/spelling.ts';
import { collectingUntranslated, languageSpoken, perLanguage, speaking, spokenWords } from '../../src/shared/language.ts';
import { ONE_ENGLISH } from '../../src/families/harmony-one/english.ts';
import { ONE_LANGUAGES, type OneWords } from '../../src/families/harmony-one/words.ts';
import { FOUR_SLOT_ENGLISH } from '../../src/families/harmony-600-650-700/english.ts';
import { FOUR_SLOT_LANGUAGES, type FourSlotWords } from '../../src/families/harmony-600-650-700/words.ts';
import { wordsReadAtLoad, wordsReadAtLoadIn } from './wordsatload.ts';
import { referenceBuilt } from '../references/shared.ts';

type Json = any;
const REFERENCES = new URL('../references/', import.meta.url);
const reference = (name: string): Json => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8'));
const SOURCES = { builtAt: '2026-11-15T09:00:00' };

/** The test's own language, a code no language has. */
const TEST = 'zz';

test('a family\'s words answer in the language spoken when asked, a word the file lacks in English and told once to the build collecting', () => {

  const english = { title: 'Devices', back: 'Back', lines: ['one', 'two'] as const };
  const languages: Record<string, Partial<typeof english>> = { en: english, [TEST]: { title: 'Zevices' } };
  const words = spokenWords('a test family', english, languages);

  // Outside every build, English, and nothing told.
  assert.equal(languageSpoken(), 'en');
  const outside = collectingUntranslated(() => [words.title, words.back]);
  assert.deepEqual([outside.result, outside.untranslated], [['Devices', 'Back'], []]);

  // Speaking the test language: its own word, the English where it has none, each lacking word told once.
  const inside = collectingUntranslated(() => speaking(TEST, () => [words.title, words.back, words.back, words.lines[1]]));
  assert.deepEqual(inside.result, ['Zevices', 'Back', 'Back', 'two']);
  assert.deepEqual(inside.untranslated, [
    { family: 'a test family', language: TEST, word: 'back' },
    { family: 'a test family', language: TEST, word: 'lines' },
  ]);

  // A build inside a build hands its words on; and the language spoken ends with the work.
  const outer = collectingUntranslated(() => speaking(TEST, () => collectingUntranslated(() => words.back).untranslated.length));
  assert.deepEqual([outer.result, outer.untranslated.length, languageSpoken()], [1, 1, 'en']);

  // A table made once per language: one object within a language, another in another, its words told every time.
  let made = 0;
  const table = perLanguage(() => {
    made += 1;
    return { back: words.back };
  });
  const first = collectingUntranslated(() => speaking(TEST, () => table()));
  const again = collectingUntranslated(() => speaking(TEST, () => table()));
  assert.equal(first.result, again.result);
  assert.deepEqual([first.untranslated.length, again.untranslated.length, made], [1, 1, 1]);
  assert.notEqual(table(), first.result);
  assert.equal(made, 2);

});

test('no module of the two screen families reads a word when it loads, and the control finds one that does', () => {

  const family = (folder: string) => fileURLToPath(new URL(`../../src/families/${folder}/`, import.meta.url));

  assert.deepEqual(wordsReadAtLoadIn(family('harmony-one'), 'ONE_WORDS', ['words.ts', 'english.ts']), {});
  assert.deepEqual(wordsReadAtLoadIn(family('harmony-600-650-700'), 'FOUR_SLOT_WORDS', ['words.ts', 'english.ts']), {});

  const source = [
    'const TITLE = ONE_WORDS.activityMenuTitle;',
    'const LINES = [[ONE_WORDS.startupLines[0], 179]];',
    'const title = (): string => ONE_WORDS.optionsKey;',
    'function draw() { return ONE_WORDS.back; }',
    'const table = perLanguage(() => [ONE_WORDS.ok]);',
  ].join('\n');
  assert.deepEqual(wordsReadAtLoad(source, 'ONE_WORDS'), ['1: activityMenuTitle', '2: startupLines']);

});

/**
 * Every text a configuration's screens draw, decoded: every program a page's program reaches through its calls,
 * jumps and switches, each text drawn in it.
 */
function textsDrawn(c: Container): Set<string> {

  const map = characterMap(c);
  assert.ok(map !== undefined);
  const texts = new Set<string>();
  const seen = new Set<number>();

  const visit = (address: number): void => {
    if (seen.has(address)) return;
    seen.add(address);
    for (const one of screenProgram(c, address) ?? []) {
      const glyphs = textGlyphs(c, one);
      if (glyphs !== undefined) texts.add(decode(glyphs, map));
      one.targets.forEach(visit);
    }
  };
  for (const record of modeRecords(c) ?? []) for (const page of record.pages) visit(page.program);

  return texts;

}

/** A language's file entered for the length of `work`, and taken out after it. */
function withLanguage<W>(languages: Readonly<Record<string, Partial<W>>>, words: Partial<W>, work: () => void): void {
  const table = languages as Record<string, Partial<W>>;
  table[TEST] = words;
  try {
    work();
  } finally {
    delete table[TEST];
  }
}

/** What a model's document in the test language gives: its capabilities' list, the check's errors, and the build. */
function inTestLanguage(name: string) {

  const json = reference(name);
  json.language = TEST;
  const document = recipe.open(json);
  const listed = capabilitiesOf(document.model.skin!)!.properties.languages;
  const errors = recipe.check(document).filter((one) => one.severity === 'error').map((one) => one.message);

  return { document, listed, errors };

}

for (const [name, model, languages, english, given, lacking] of [
  // Two words each whose English is drawn once, by that word alone, and how many other words the build asks the
  // language for, each named once as lacking.
  ['one-empty', 'Harmony One', ONE_LANGUAGES, ONE_ENGLISH, { activityMenuTitle: 'Zz Menu', timeOfDayTitle: 'Zz Hours' }, 40],
  ['h650-empty', 'Harmony 650', FOUR_SLOT_LANGUAGES, FOUR_SLOT_ENGLISH, { offTitle: 'Zz Off', terminateEntry: 'Zz End' }, 18],
] as const) {
  test(`a ${model} document in a language its family lists builds in it: the language's words where it has them, the English ones where it lacks them, each lacking one named`, () => {

    // The control: no file, so not listed, the check refuses it and the build does not build it.
    const held = Object.keys(languages);
    const without = inTestLanguage(name);
    assert.deepEqual(without.listed, held);
    assert.equal(without.errors.filter((message) => message.includes(TEST)).length, 1, JSON.stringify(without.errors));
    assert.throws(() => buildFromRecipe(without.document, SOURCES), (error: unknown) => error instanceof NotBuiltError);

    const englishBuilt = buildFromRecipe(recipe.open(reference(name)), SOURCES);
    assert.equal(englishBuilt.kind, 'configuration');
    assert.deepEqual(englishBuilt.untranslated, []);
    const englishTexts = textsDrawn(parse((englishBuilt as { bytes: Uint8Array }).bytes));

    withLanguage<OneWords | FourSlotWords>(languages, given, () => {
      const { document, listed, errors } = inTestLanguage(name);
      assert.deepEqual(listed, [...held, TEST]);
      assert.deepEqual(errors, []);

      const built = buildFromRecipe(document, SOURCES);
      assert.equal(built.kind, 'configuration');
      const texts = textsDrawn(parse((built as { bytes: Uint8Array }).bytes));
      // The two given are drawn and their English no more; the English build draws neither of the two.
      for (const [key, word] of Object.entries(given)) {
        const was = (english as unknown as Record<string, unknown>)[key] as string;
        assert.ok(englishTexts.has(was), `${model} draws ${was} in English`);
        assert.ok(!englishTexts.has(word), `${model} draws no ${word} in English`);
        assert.ok(texts.has(word), `${model} draws ${word}`);
        assert.ok(!texts.has(was), `${model} draws no ${was}`);
      }
      // Every word the build asked that the file lacks is named, once, and none of the two given.
      const named = built.untranslated.map((one) => one.word);
      assert.equal(named.length, lacking, `${model} names ${named.length} lacking words`);
      assert.equal(new Set(named).size, named.length);
      assert.ok(built.untranslated.every((one) => one.language === TEST && Object.hasOwn(english, one.word)));
      assert.deepEqual(named.filter((word) => Object.hasOwn(given, word)), []);
    });

    // Taken out again, the language is not listed: the file is what listed it.
    assert.deepEqual(inTestLanguage(name).listed, held);

  });
}

test('a document stating English builds byte for byte what the one stating no language builds, our record left out', () => {
  // The record names the document by a checksum of it, which stating a language changes; nothing else may.
  const sources = { ...SOURCES, record: false } as const;
  for (const name of ['one-empty', 'h650-empty']) {
    const json = reference(name);
    delete json.language;
    const none = buildFromRecipe(recipe.open(json), sources) as { bytes: Uint8Array };
    json.language = 'en';
    const stated = buildFromRecipe(recipe.open(json), sources) as { bytes: Uint8Array };
    assert.deepEqual(Buffer.from(stated.bytes), Buffer.from(none.bytes), name);
  }
});

for (const [name, model, languages, given] of [
  ['one-empty', 'Harmony One', ONE_LANGUAGES, { activityMenuTitle: 'Zz Ménu' }],
  ['h650-empty', 'Harmony 650', FOUR_SLOT_LANGUAGES, { offTitle: 'Zz Arrêt' }],
] as const) {
  test(`a ${model} document in a language whose words hold a letter beyond ASCII gives that letter a code and draws the word whole`, () => {

    // The remote's own words are counted with the document's texts for the letters a configuration spells,
    // `drawnLetters`: where they were not, a document of ASCII names in a language whose words hold an accent built
    // a configuration whose character map has no code for that letter. The empty document draws no text of its own,
    // so the letter can only have come from the language's words.
    withLanguage<OneWords | FourSlotWords>(languages, given, () => {
      const { document, errors } = inTestLanguage(name);
      assert.deepEqual(errors, []);
      const built = buildFromRecipe(document, SOURCES);
      assert.equal(built.kind, 'configuration');
      const c = parse((built as { bytes: Uint8Array }).bytes);
      const word = Object.values(given)[0]!;
      const letter = [...word].find((one) => one.codePointAt(0)! > 0x7e)!;
      assert.ok([...characterMap(c)!.codes.values()].includes(letter), `${model} gives ${letter} a code`);
      assert.ok(textsDrawn(c).has(word), `${model} draws ${word}`);
    });

  });
}

/**
 * Every text a page of `c` draws past the screen's left or right edge, over every variant of every page, as its place
 * and width: a text pictures paint over afterwards is never seen and is left out.
 */
function pastTheEdge(c: Container): string[] {

  const width = blankScreen(c)!.width;
  const past = new Set<string>();
  for (const program of new Set(modePages(c).map((page) => page.program))) {
    renderVariants(c, program, 64, (text) => {
      if (text.covered || text.width === 0) return;
      if (text.x < 0 || text.x + text.width > width) past.add(`${text.width} pixels wide at x ${text.x} in font ${text.font}`);
    });
  }

  return [...past];

}

/** `name`'s document built in `language`, the bytes parsed. */
function builtIn(name: string, language: string): Container {

  const json = reference(name);
  json.language = language;
  const built = buildFromRecipe(recipe.open(json), SOURCES);
  assert.equal(built.kind, 'configuration', `${name} in ${language}`);

  return parse((built as { bytes: Uint8Array }).bytes);

}

for (const [names, model, tier] of [
  [['one-empty', 'h650-empty'], 'empty documents', {}],
  [['one-test', 'h650-test', 'h600-five', 'h700-test-bright'], 'test setups', slow()],
] as const) {
  test(`every language the Harmony One and the Harmony 600, 650 and 700 list builds their ${model} with every text inside the screen`, tier, () => {
    for (const name of names) {
      const listed = Object.keys(name.startsWith('one') ? ONE_LANGUAGES : FOUR_SLOT_LANGUAGES);
      assert.ok(listed.includes('en'), `${name}'s family lists English`);
      for (const language of listed) {
        // In English a test setup's build is the one its reference's fingerprint is of, since a document stating
        // English builds what one stating no language builds, the test above; that build is made once for every
        // test that reads it. Any other language is built here.
        const setup = !name.endsWith('-empty');
        if (setup) assert.equal(reference(name).language, undefined, `${name} states no language`);
        const built = setup && language === 'en' ? parse(referenceBuilt(name).bytes) : builtIn(name, language);
        assert.deepEqual(pastTheEdge(built), [], `${name} in ${language} draws nothing past the edge`);
      }
    }
  });
}

test('the control: a word too wide for its place stops the build at its place or is seen past the screen\'s edge', () => {

  const wide = 'W'.repeat(40);
  // A title of the Harmony One's menus builds and runs past the edge, which the measure sees.
  withLanguage<OneWords>(ONE_LANGUAGES, { activityMenuTitle: wide }, () => {
    assert.equal(pastTheEdge(builtIn('one-empty', TEST)).length, 1);
  });
  // The Harmony 650's Off title stops the build at the start up screen's own refusal.
  withLanguage<FourSlotWords>(FOUR_SLOT_LANGUAGES, { offTitle: wide }, () => {
    assert.throws(() => builtIn('h650-empty', TEST), /does not fit/);
  });
  // The same document in English draws nothing past the edge, so the one counted above is the wide word's.
  assert.deepEqual(pastTheEdge(builtIn('one-empty', 'en')), []);

});
