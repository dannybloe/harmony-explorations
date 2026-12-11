/**
 * **No reader of the Harmony One finds a screen by a word it draws**, so the remote's own words show in the chosen
 * language: every fixed word the remote
 * draws comes from the language's file, `families/harmony-one/words.ts`, and a reader that picked a screen, a font or
 * a refusal by one of them would read only the English builds and keep that word English in every other.
 *
 * **The readers, the word each found its screens by, and what each reads now.**
 *
 * * The device lists of a build with no device, `oneDeviceLists`: by the title "Devices". Now as every mode titled
 *   like the idle list, the list the Devices record's idle case enters.
 * * The Devices key's font on an activity's screen, `devicesFont` in `activityscreen.ts`: the fonts the idle list
 *   draws "Devices" in. Now the fonts the idle list draws its title in, at the title's place.
 * * An activity's start up screen, `describeOneActivityScreens`: by its title starting with "Starting". Now by the
 *   title ending in the name of one of the activity screens read before it, its working screens and subscreens.
 * * The power off help, `oneHelpScreenModes`: by "PowerOff", "Attemping to fix the problem..." and "Nothing to do".
 *   Now the attempt screen is the one the Help binding's value map enters, `0xA6` with a map, its entry for key 0;
 *   "Nothing to do" the screen it reaches whose page binds Yes alone. An activity's help, `oneActivityHelpChains`, by
 *   the same two words: now by its Help binding entering a screen of one page with a title and no list on the page.
 * * The welcome tour and the Remote Assistant, `oneTourScreenModes`: by each tour screen's first line, "PowerOff:" and
 *   "Remote Assistant:". Now a tour screen by its chrome and the place of the picture it draws first, and the
 *   Assistant's five by the wiring's ladder and the touches between them.
 * * The fixed screens, `oneFixedScreenModes`: by their titles, by "Screen sensitivity is set to" and by the level
 *   after it. Now the clock pickers by the field their tick handler selects, Screen Sensitivity by its five buttons
 *   sending the touch panel a level, each confirmation as the screen its level's button enters, Options as the one
 *   its Back enters, and Time of Day as the one a minute enters where that is not Options.
 * * The clock header's hours, `oneClockHours`: refused a Sunday drawn as anything but "Sun". Now the day is the
 *   word the program draws, whatever the language.
 * * The help's questions, read back for a device's name, `describeOneHelpScreens`: by English sentences. Now by the
 *   sentence of the language spoken, the device's name where the word places it.
 *
 * **What is held here.**
 *
 * 1. **On every English compile and both references, each reader finds exactly the screens drawing the word it found
 *    them by**, the word finder kept in this file, `foundByWords`, against `foundByStructure`: the two are the old
 *    readers' question and the new ones', read off different bytes, the texts the screens draw against their
 *    bindings, chrome and wiring. On a step the pair, in the slow tier all eighteen, each compile's count exact.
 * 2. **In a language whose every word differs, each reader finds the same screens as in English**, both references
 *    built in the test language, `zz`, every word of the English file with each of its words spelled backwards, so a
 *    line keeps its width and its letters and no word is the English one. The word finder over the test language's
 *    words finds what the structure finds there too.
 * 3. **The control bites**: on those builds the word finder over the English words finds none of the screens, so a
 *    reader put back on its English word reads nothing in another language, which is what kept the words English.
 *    Run by hand once: the device lists' reader put back on "Devices" passes the first test and fails the second on
 *    the test language's empty build, its two lists not found.
 * 4. **The Dutch compile**, Logitech's one compile in another language, is read by every reader, where before all but
 *    the device lists refused it or found nothing; what each finds is asserted, 44 finds over the keys of the first
 *    test, none of them by an English word.
 *
 * Every figure is exact. Sources checked before the work: the family's readers and their tests, the reference's page
 * on the compiler, `reference/architectures/harmony-one/compiler.md`, and the reason the words come from a language's
 * file; Logitech's client was not
 * needed, the screens being read off the compiles.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ONE_FAMILY, require_, sampled, skipUnless } from '@freeharmony-sdk/lab';
import { buildFromRecipe } from '../../../src/node.ts';
import { type Container, parse } from '../../../src/container/gspm.ts';
import { modeRecords } from '../../../src/container/sections.ts';
import { screenProgram } from '../../../src/screens/screen.ts';
import { decode } from '../../../src/screens/text.ts';
import { textGlyphs } from '../../../src/shared/spelling.ts';
import { speaking } from '../../../src/shared/language.ts';
import { oneCharacterMap } from '../../../src/families/harmony-one/screentexts.ts';
import { TITLE_AT } from '../../../src/families/harmony-one/screentemplate.ts';
import { ONE_ENGLISH } from '../../../src/families/harmony-one/english.ts';
import { ONE_LANGUAGES, type OneWords } from '../../../src/families/harmony-one/words.ts';
import { oneDeviceLists } from '../../../src/families/harmony-one/devicelists.ts';
import { oneActivityScreenModes } from '../../../src/families/harmony-one/activityscreens.ts';
import { checkOneHelpScreens, oneActivityHelpChains, oneHelpScreenModes } from '../../../src/families/harmony-one/helpscreens.ts';
import { ONE_ASSISTANT_SCREENS, ONE_TOUR_SCREENS, oneTourScreenModes } from '../../../src/families/harmony-one/tourscreens.ts';
import {
  ONE_SENSITIVITY_LEVELS,
  oneFixedClockHours,
  oneFixedScreenModes,
  oneFixedScreenNames,
} from '../../../src/families/harmony-one/fixedscreens.ts';
import { checkOneClockHeader, oneClockHeaderEntries, oneClockHours } from '../../../src/families/harmony-one/clockheader.ts';
import '../../../src/support/resources.node.ts';
import { referenceBuilt, referenceBuiltAt, referenceDocument } from '../../references/shared.ts';

type Json = any;

const DUTCH = 'one_friend_asfound_config';
const ENGLISH = ONE_FAMILY.full.filter((name) => name !== DUTCH);
/** The test's own language, a code no language has. */
const TEST = 'zz';

/** The references' own builds, in English, each parsed once for the tests of this file. */
const ENGLISH_BUILDS = new Map<string, Container>();

/**
 * What a reference builds to, in the language its document is given.
 *
 * In English it is the reference's own build, the one its fingerprint is of, made once for every test that reads it,
 * `referenceBuilt`. In the test's own language it is built here each time and never kept: that language is entered in
 * the family's table for the length of a call, `withLanguage`, which the key a build is kept under cannot see, so a
 * kept build would be handed to a later run whose table holds other words.
 */
function built(name: string, language?: string): Container {

  if (language === undefined) {
    let english = ENGLISH_BUILDS.get(name);
    if (english === undefined) ENGLISH_BUILDS.set(name, english = parse(referenceBuilt(name).bytes));
    return english;
  }

  const spoken = {
    ...referenceDocument(name) as object,
    language,
  };
  const result = buildFromRecipe(spoken, { builtAt: referenceBuiltAt(name) });

  assert.equal(result.kind, 'configuration', name);

  return parse((result as { bytes: Uint8Array }).bytes);

}

/** Every text each mode draws, decoded, with where: every program its pages reach through calls, jumps and switches. */
function textsByMode(c: Container): Map<number, { text: string; at: string }[]> {

  const map = oneCharacterMap(c);
  assert.ok(map !== undefined);
  const out = new Map<number, { text: string; at: string }[]>();

  (modeRecords(c) ?? []).forEach((record, mode) => {
    const seen = new Set<number>();
    const texts: { text: string; at: string }[] = [];
    const visit = (address: number): void => {
      if (seen.has(address)) return;
      seen.add(address);
      for (const one of screenProgram(c, address) ?? []) {
        const glyphs = textGlyphs(c, one);
        if (glyphs !== undefined) texts.push({ text: decode(glyphs, map), at: `${one.operands[0]},${one.operands[1]}` });
        one.targets.forEach(visit);
      }
    };
    for (const page of record.pages) visit(page.program);
    out.set(mode, texts);
  });

  return out;

}

const TITLE = `${TITLE_AT[0]},${TITLE_AT[1]}`;
const ascending = (modes: readonly number[]): number[] => [...modes].sort((a, b) => a - b);

/** The fixed screens' title words by the screen's name, the word property of the language's file. */
function titleOf(name: string): keyof OneWords | undefined {

  if (name === 'Options') return 'optionsTitle';
  if (name === 'Screen Sensitivity') return 'sensitivityTitle';
  if (name === 'Year') return 'yearTitle';
  if (name === 'Month' || name === 'Month in a leap year') return 'monthTitle';
  if (/^Day \d+$/.test(name)) return 'dayTitle';
  if (name === 'Hour') return 'hourTitle';
  if (name === 'Minute') return 'minuteTitle';
  if (name === 'Time of Day') return 'timeOfDayTitle';

  return undefined;

}

/** A tour screen's lines, the word property of the language's file, by the screen's name. */
const tourLines = (name: string): keyof OneWords => `tour${name.replace('Tour ', '').replaceAll(' ', '').replace('TV', 'Tv')}` as keyof OneWords;

/** The fixed screens' names and modes, as `oneFixedScreenModes` lists them for the configuration's year and clock. */
function fixedNamed(c: Container): [string, number][] {

  const year = Number(c.builtAt?.slice(0, 4));
  const names = oneFixedScreenNames(Number.isInteger(year) ? year : 2026, oneFixedClockHours(c));
  const modes = oneFixedScreenModes(c);

  return names.map((name, i) => [name, modes[i] as number]);

}

/**
 * What the readers find by structure, by the word each found its screens by before: the screens that word was drawn
 * on, so `foundByWords` answers the same question off the texts.
 */
function foundByStructure(c: Container): Record<string, number[]> {

  const found: Record<string, number[]> = {};
  const help = oneHelpScreenModes(c);
  const chains = oneActivityHelpChains(c);
  const tour = oneTourScreenModes(c);
  const fixed = fixedNamed(c);

  found.deviceListTitle = oneDeviceLists(c).map((one) => one.mode);
  found.starting = oneActivityScreenModes(c).startups;
  found.helpAttemptLine = [help.modes[0] as number, ...chains.map((one) => one.modes[0] as number)];
  found.helpNothing = help.modes.length === 2 ? [help.modes[1] as number] : [];
  ONE_TOUR_SCREENS.forEach((name, i) => {
    if (tour.tour) found[tourLines(name)] = [tour.modes[i] as number];
  });
  found.assistantTitle = tour.assistant ? tour.modes.slice(tour.tour ? ONE_TOUR_SCREENS.length : 0) : [];
  for (const [name, mode] of fixed) {
    const title = titleOf(name);
    if (title !== undefined) found[title] = [...(found[title] ?? []), mode];
  }
  found.sensitivitySet = fixed.filter(([name]) => name.startsWith('Sensitivity ')).map(([, mode]) => mode);
  ONE_SENSITIVITY_LEVELS.forEach(([level], i) => {
    found[`sensitivityLevels ${i}`] = fixed.filter(([name]) => name === `Sensitivity ${level}`).map(([, mode]) => mode);
  });

  return Object.fromEntries(Object.entries(found).map(([key, modes]) => [key, ascending(modes)]));

}

/**
 * The same, found as the readers found them before: the modes drawing each word, a title at the title's place, a
 * start up title by its first word, a tour screen by its first line, and a level apart from Screen Sensitivity's own
 * buttons. The keys are `foundByStructure`'s, and a key it holds no screens for is asked all the same.
 */
function foundByWords(c: Container, words: OneWords, keys: readonly string[]): Record<string, number[]> {

  const texts = textsByMode(c);
  const drawing = (test: (one: { text: string; at: string }) => boolean): number[] =>
    ascending([...texts].filter(([, drawn]) => drawn.some(test)).map(([mode]) => mode));
  const titled = (word: string): number[] => drawing((one) => one.at === TITLE && one.text === word);
  // A sentence wrapped over lines, as our builds wrap the attempt line, is found in the screen's texts joined.
  const sentence = (word: string): number[] =>
    ascending([...texts].filter(([, drawn]) => drawn.map((one) => one.text).join(' ').includes(word)).map(([mode]) => mode));
  const sensitivity = titled(words.sensitivityTitle);

  return Object.fromEntries(keys.map((key): [string, number[]] => {
    if (key === 'starting') return [key, drawing((one) => one.text.startsWith(words.starting))];
    if (key === 'helpAttemptLine' || key === 'helpNothing' || key === 'sensitivitySet') return [key, sentence(words[key])];
    if (key.startsWith('tour')) return [key, drawing((one) => one.text === (words[key as keyof OneWords] as readonly string[])[0])];
    if (key.startsWith('sensitivityLevels ')) {
      const level = words.sensitivityLevels[Number(key.split(' ')[1])] as string;
      return [key, drawing((one) => one.text === level).filter((mode) => !sensitivity.includes(mode))];
    }
    return [key, titled(words[key as keyof OneWords] as string)];
  }));

}

/** Every key a reader is asked by, whether a configuration holds its screens or not. */
const KEYS = [
  'deviceListTitle', 'starting', 'helpAttemptLine', 'helpNothing', ...ONE_TOUR_SCREENS.map(tourLines), 'assistantTitle',
  'optionsTitle', 'sensitivityTitle', 'yearTitle', 'monthTitle', 'dayTitle', 'hourTitle', 'minuteTitle', 'timeOfDayTitle',
  'sensitivitySet', ...ONE_SENSITIVITY_LEVELS.map((_, i) => `sensitivityLevels ${i}`),
];

/** `foundByStructure` with every key, a key with no screens empty. */
function structureFinds(c: Container): Record<string, number[]> {

  const found = foundByStructure(c);

  return Object.fromEntries(KEYS.map((key) => [key, found[key] ?? []]));

}

/** How many screens the readers find on each compile and reference, summed over the keys: a confirmation counts under two. */
const FOUND: Readonly<Record<string, number>> = {
  one_config: 59,
  one_config_unprogrammed: 43,
  one_spare_after_sync: 42,
  one_spare_myharmony: 60,
  one_spare_20260830: 60,
  calibration_one: 45,
  calibration_favchannels: 45,
  calibration_favzero: 60,
  compiled_protocols: 60,
  compiled_protocols_2: 60,
  compiled_protocols_3: 60,
  harvest_one_two_devices: 39,
  harvest_one_families_1: 40,
  harvest_one_families_2: 39,
  harvest_one_families_3: 39,
  one_friend_legacy_sync_config: 48,
  phase7_before: 45,
  phase7_after: 45,
  'one-empty': 24,
  // Five more than the build before every activity got its own help by default: each of the five activities' help
  // attempt screens draws the attempt line, `helpAttemptLine`.
  'one-test': 38,
};

test('on every English Harmony One compile and both references, each reader finds by structure exactly the screens that draw the word it found them by, every word on some screen, the pair on a step and in the slow tier all eighteen, 889 finds of a screen by a word',
     skipUnless(...sampled(ONE_FAMILY, ENGLISH)), () => {

  const walked = sampled(ONE_FAMILY, ENGLISH);
  const population: [string, () => Container][] = [
    ...walked.map((name): [string, () => Container] => [name, () => parse(require_(name))]),
    ['one-empty', () => built('one-empty')],
    ['one-test', () => built('one-test')],
  ];
  const somewhere = new Set<string>();
  let compiles = 0;

  for (const [name, load] of population) {
    const c = load();
    const structure = structureFinds(c);
    const count = Object.values(structure).flat().length;

    assert.deepEqual(foundByWords(c, ONE_ENGLISH, KEYS), structure, name);
    assert.equal(count, FOUND[name], name);
    for (const [key, modes] of Object.entries(structure)) if (modes.length > 0) somewhere.add(key);
    if (!name.startsWith('one-')) compiles += count;
  }

  // Every word is drawn on some screen walked, so no key is held by two empty lists alone.
  assert.deepEqual(KEYS.filter((key) => !somewhere.has(key)), []);
  if (walked.length === ENGLISH.length) assert.equal(compiles, 889);

});

/** A language's file entered for the length of `work`, and taken out after it. */
function withLanguage(words: OneWords, work: () => void): void {

  const table = ONE_LANGUAGES as Record<string, Partial<OneWords>>;
  table[TEST] = words;

  try {
    work();
  } finally {
    delete table[TEST];
  }

}

/** Each word of a text spelled backwards, in its place: a line keeps its letters, its width and where it wraps. */
const backwards = (text: string): string => text
  .split(' ')
  .map((word) => [...word].reverse().join(''))
  .join(' ');

/** Characters no word holds, standing in for what a sentence of the file is given. */
const PLACES = ['\u0011', '\u0012', '\u0013'];

/**
 * A word of the file in the test language: a text backwards, a list word by word, and a sentence with its own words
 * backwards and what it is given placed as given, so the device a help question names reads back as the device.
 */
function inTheTestLanguage(value: unknown): unknown {

  if (typeof value === 'string') return backwards(value);
  if (Array.isArray(value)) return value.map(inTheTestLanguage);
  if (typeof value !== 'function') return value;

  const sentence = value as (...given: string[]) => string;
  const form = sentence(...PLACES.slice(0, sentence.length));

  return (...given: string[]): string => form
    .split(/([\u0011-\u0013])/)
    .map((part) => (PLACES.includes(part) ? given[PLACES.indexOf(part)] as string : backwards(part)))
    .join('');

}

/** Every word of the English file in the test language. */
const TEST_WORDS = Object.fromEntries(Object.entries(ONE_ENGLISH).map(([key, value]) => [key, inTheTestLanguage(value)])) as unknown as OneWords;

/** Every text a word of the file draws, a sentence's with a name given. */
const textsOf = (words: OneWords): string[] => Object.values(words).flatMap((value: unknown) => {
  if (typeof value === 'function') return [(value as (...given: string[]) => string)('Tv', 'HDMI1')];
  return Array.isArray(value) ? value as string[] : [value as string];
});

test('both references built in a language whose every word differs from English: each reader finds the same screens as in English and the checks read them as they read the English, the word finder over that language\'s words finds them too, and over the English words none, so a reader put back on its word reads nothing',
     () => {

  // No word of the test language is the English one.
  const english = textsOf(ONE_ENGLISH);
  const other = textsOf(TEST_WORDS);

  assert.equal(other.length, english.length);
  assert.deepEqual(other.filter((text, i) => text === english[i]), []);

  withLanguage(TEST_WORDS, () => {
    for (const name of ['one-empty', 'one-test']) {
      const inEnglish = built(name);
      const inTheTest = built(name, TEST);
      const found = structureFinds(inTheTest);

      // The same screens by structure, and every reader's whole answer the same.
      assert.deepEqual(found, structureFinds(inEnglish), name);
      assert.deepEqual(oneDeviceLists(inTheTest), oneDeviceLists(inEnglish), name);
      assert.deepEqual(oneActivityScreenModes(inTheTest), oneActivityScreenModes(inEnglish), name);
      assert.deepEqual(oneHelpScreenModes(inTheTest), oneHelpScreenModes(inEnglish), name);
      assert.deepEqual(oneActivityHelpChains(inTheTest), oneActivityHelpChains(inEnglish), name);
      assert.deepEqual(oneTourScreenModes(inTheTest), oneTourScreenModes(inEnglish), name);
      assert.deepEqual(oneFixedScreenModes(inTheTest), oneFixedScreenModes(inEnglish), name);
      assert.equal(oneFixedClockHours(inTheTest), oneFixedClockHours(inEnglish), name);
      assert.equal(oneClockHours(inTheTest, oneClockHeaderEntries(inTheTest).addresses[3] as number), 12, name);

      // The power off help's and the clock header's checks describe each in the language spoken, the help's questions
      // read for their devices in its sentences, and build it again to the same bytes as in English. The other checks
      // are Logitech's compiles' and refuse a build of ours in English as well.
      for (const check of [checkOneHelpScreens, checkOneClockHeader]) {
        assert.deepEqual(speaking(TEST, () => check(inTheTest)), check(inEnglish), `${name} ${check.name}`);
      }

      // The word finder over the test language's words finds what the structure finds; over the English words, the
      // readers' words before, nothing at all.
      assert.deepEqual(foundByWords(inTheTest, TEST_WORDS, KEYS), found, name);
      assert.deepEqual(Object.values(foundByWords(inTheTest, ONE_ENGLISH, KEYS)).flat(), [], name);
      assert.ok(Object.values(found).flat().length > 0, name);
    }
  });

});

test('the Dutch compile, Logitech\'s one Harmony One compile in another language, is read by every reader, where all but the device lists refused it or found nothing, and the word finder over the English words finds none of its screens',
     skipUnless(DUTCH), () => {

  const c = parse(require_(DUTCH));
  const found = structureFinds(c);
  const help = oneHelpScreenModes(c);
  const tour = oneTourScreenModes(c);

  assert.equal(oneDeviceLists(c).length, 3);
  assert.deepEqual(oneActivityScreenModes(c).startups.length, 1);
  assert.deepEqual(help.modes, [111, 114, 73, 43, 100, 51, 81, 44, 56]);
  assert.deepEqual(oneActivityHelpChains(c).map((one) => [one.set, one.working, one.modes.length]), [[8, 53, 14]]);
  assert.deepEqual([tour.modes.length, tour.tour, tour.assistant], [16, true, true]);
  assert.equal(oneFixedScreenModes(c).length, 25);
  assert.equal(oneFixedClockHours(c), 12);
  assert.equal(oneClockHours(c, oneClockHeaderEntries(c).addresses[3] as number), 12);
  // 44 finds by structure over the keys, and none of them by the English words.
  assert.equal(Object.values(found).flat().length, 44);
  assert.deepEqual(Object.values(foundByWords(c, ONE_ENGLISH, KEYS)).flat(), []);

});
