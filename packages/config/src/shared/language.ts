/**
 * **The language a build draws the remote's own words in**, handed down from the document to every builder, and the
 * build's report of every word a language's file lacks.
 *
 * **Why a binding and not a parameter.** The words a screen family draws, its menus' titles, its keys' words, its
 * firmware screens' lines, are asked by dozens of builders several calls deep, each from the family's words,
 * `ONE_WORDS` or `FOUR_SLOT_WORDS`. Threading a language through every one of those signatures would touch every
 * builder for a value only the words read. So the family's entry points that build or judge a document, its
 * `fromRecipe`, `buildRefusals` and `nameRefusal`, run their work inside `speaking`, `inTheDocumentsLanguage`, and the
 * family's words answer in the language spoken at the moment a builder asks, `spokenWords`. Outside every such work,
 * a composer run onto one of Logitech's compiles in a test or an edit in place, the language is English.
 *
 * **A word a language's file lacks is drawn in English and reported.** A second language's file may be partial; the
 * builder still draws a word in its place, the English one, and the build says which words it drew so, `Untranslated`,
 * as `Built.untranslated`, so an application can tell the person which words their remote will show in English. A
 * word is noted where it is asked and reported once, `collectingUntranslated`, as a cut name is, `shared/cutnames.ts`.
 *
 * **What follows from asking at the moment of drawing**: a word read into a constant when a module loads would be the
 * language spoken then, English, whatever a document states. So a builder asks for its words inside the function that
 * draws them, and `test/families/language.test.ts` holds the families' sources to that.
 *
 * The same on every screen family, the Harmony One's and the Harmony 600, 650 and 700's, which is why it is here and
 * not in a family: which words a family has, and in which languages, is the family's.
 *
 * @privateRemarks
 * R94; decision 49.
 */
import type { Recipe } from '../recipe/recipe.ts';

/** The language spoken where no document states one, and the one every family's words are complete in. */
const ENGLISH = 'en';

/**
 * **A word a build drew in English because the language it builds in has no such word**: the family's words it was
 * asked of, the language, and the word by its key in the family's file, `OneWords` or `FourSlotWords`.
 *
 * @privateRemarks
 * R94.
 */
export interface Untranslated {
  readonly family: string;
  readonly language: string;
  readonly word: string;
}

/** The languages spoken by the work running at this moment, the innermost last. */
const SPEAKING: string[] = [];

/** The words noted by the builds collecting at this moment, one list per build, the innermost last. */
const COLLECTING: Untranslated[][] = [];

/** **The language spoken at this moment**: the innermost `speaking`'s, or English outside every one. */
export function languageSpoken(): string {
  return SPEAKING.at(-1) ?? ENGLISH;
}

/** **Run `work` speaking `language`**: every family's words it asks answer in that language. */
export function speaking<T>(language: string, work: () => T): T {

  SPEAKING.push(language);

  try {
    return work();
  } finally {
    SPEAKING.pop();
  }

}

/**
 * **A family's entry point that runs in the language its document states**, English where it states none: `entry`
 * itself, its first argument the document, its work run inside `speaking`.
 */
export function inTheDocumentsLanguage<A extends readonly unknown[], R>(
  entry: (recipe: Recipe, ...rest: A) => R,
): (recipe: Recipe, ...rest: A) => R {
  return (recipe, ...rest) => speaking(recipe.language ?? ENGLISH, () => entry(recipe, ...rest));
}

/**
 * **Run a build and collect the words it drew in English for want of a translation**, each once by its family,
 * language and key, in the order first noted. A build inside this one hands its words to this one too.
 */
export function collectingUntranslated<T>(work: () => T): { readonly result: T; readonly untranslated: readonly Untranslated[] } {

  const noted: Untranslated[] = [];
  COLLECTING.push(noted);

  let result: T;
  try {
    result = work();
  } finally {
    COLLECTING.pop();
    COLLECTING.at(-1)?.push(...noted);
  }

  const seen = new Set<string>();
  const untranslated = noted.filter((one) => {
    const key = `${one.family}\u0000${one.language}\u0000${one.word}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return { result, untranslated };

}

/**
 * **A family's words as the builders ask them**: an object of the English file's shape whose every word is the one
 * of the language spoken at the moment it is asked, `languageSpoken`, from that language's file in `languages`, and
 * the English one where that file lacks it, which is noted for the build to report. A language with no file at all
 * is answered in English and noted alike, though a build never speaks one: the family lists only the languages it has
 * a file for, and a document stating another is refused before anything is built.
 *
 * `family` names the family in a report. The English file is complete by its type; every other file is partial.
 */
export function spokenWords<W extends object>(
  family: string,
  english: W,
  languages: Readonly<Record<string, Partial<W>>>,
): W {
  return new Proxy(english, {
    get(target, key, receiver) {

      const language = languageSpoken();

      if (typeof key !== 'string' || language === ENGLISH) return Reflect.get(target, key, receiver);

      const own = Object.hasOwn(languages, language) ? languages[language] : undefined;
      if (own !== undefined && Object.hasOwn(own, key)) return (own as Record<string, unknown>)[key];

      // Asked in a language whose file lacks the word, or that has no file: drawn in English, and noted, for a word
      // the English has; any other key is no word and answers as the English object does.
      if (Object.hasOwn(target, key)) COLLECTING.at(-1)?.push({ family, language, word: key });

      return Reflect.get(target, key, receiver);

    },
  });
}

/**
 * **A table a module holds, made once per language spoken**: `make` run the first time the table is asked in a
 * language, and the same object answered every later time in it, so a table whose steps are told apart by identity,
 * a numbering's shared list, stays one object within a build as it was when the table was a constant. English is
 * made as the constant was, so a build in English draws exactly what it drew. The words `make` drew in English for
 * want of a translation are noted again each time the table is asked, so every build reports them, not the first
 * alone.
 */
export function perLanguage<T>(make: () => T): () => T {

  const made = new Map<string, { readonly value: T; readonly untranslated: readonly Untranslated[] }>();

  return () => {

    const language = languageSpoken();
    let one = made.get(language);
    if (one === undefined) {
      const { result, untranslated } = collectingUntranslated(make);
      one = { value: result, untranslated };
      made.set(language, one);
      // The first time, `collectingUntranslated` handed them on to the build around it already.
      return one.value;
    }

    COLLECTING.at(-1)?.push(...one.untranslated);

    return one.value;

  };

}
