/**
 * **The language a Harmony Touch's screens speak, as its documents choose it.** The screens carry their own words in
 * the firmware, one file of words per language, and a configuration chooses only which: the Context's `Language`, a
 * language and a country joined by a hyphen, of which the screens take the part before the hyphen and load the file
 * of that name, every word the file lacks in English, `reference/remotes/harmony-touch/display.md`. So the Touch has
 * no file of words of ours to draw from, unlike the screen families' `spokenWords`; its build writes one field.
 *
 * **The form is Logitech's client's.** MyHarmony offers the remote's language from a list of thirteen culture names,
 * a language and the country it chose for it, and keeps the choice as the account's remote language, which it also
 * hands the remote before a sync; the thirteen are the firmware's thirteen files, one for one. The table below is
 * that list, by the code a document states a language by, and English is written as the client writes it, `en-US`.
 * `test/families/harmony-touch/touch-language.test.ts` holds the table to the client's list and the firmware's files.
 *
 * **Offered: the twelve in Latin letters.** A document offers a language a person can type the remote's names in
 * too, and the requirement asks for those written in Latin letters, so Russian, the one language of the thirteen in
 * another script, is in the table, so a takeover reads it, and is not offered, so a document cannot state it.
 *
 * Measured on the Harmony Touch alone, the one model this family serves.
 *
 * @privateRemarks
 * R94; decision 49.
 */
import { DEFAULT_LANGUAGE } from '../../recipe/recipe.ts';
import { ComposeRefusal } from './compose.ts';

/**
 * **Every language the Touch's screens have a file of words in, as Logitech's client writes it in the Context**, by
 * the code of two lower case letters a document states a language by, English first and the rest in the order of
 * their codes. The part before the hyphen is the name of the firmware's file, which is what the screens read; the
 * country after it is the one the client pairs with the language, and the screens do not read it.
 */
export const TOUCH_SCREEN_LANGUAGES: Readonly<Record<string, string>> = {
  en: 'en-US',
  da: 'da-DK',
  de: 'de-DE',
  es: 'es-ES',
  fi: 'fi-FI',
  fr: 'fr-FR',
  it: 'it-IT',
  nb: 'nb-NO',
  nl: 'nl-NL',
  pl: 'pl-PL',
  pt: 'pt-PT',
  ru: 'ru-RU',
  sv: 'sv-SE',
};

/** The languages of the table whose words are not written in Latin letters, which a document is not offered: Russian. */
const NOT_IN_LATIN_LETTERS: ReadonlySet<string> = new Set(['ru']);

/**
 * **The languages a document of the Harmony Touch may state**, English first: every language of
 * `TOUCH_SCREEN_LANGUAGES` but those not in Latin letters, the family's `languages`.
 */
export function touchLanguages(): readonly string[] {
  return Object.keys(TOUCH_SCREEN_LANGUAGES).filter((code) => !NOT_IN_LATIN_LETTERS.has(code));
}

/**
 * **The language the screens take from a Context's `Language`**: the part before its last hyphen, as the screens
 * match it, `en` of `en-US`; undefined where the value is no text or holds no hyphen, which the screens take no
 * language from either.
 */
export function touchLanguageOfContext(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;

  const hyphen = value.lastIndexOf('-');

  return hyphen <= 0 ? undefined : value.slice(0, hyphen);
}

/**
 * **The Context's `Language` for a document's language**, English where the document states none. **The account's own
 * value is kept where it already speaks that language**, so a remote whose account says `en-GB` keeps `en-GB` under a
 * document in English, and a build of a document that changes nothing changes no byte of the Context; any other
 * language is written as Logitech's client writes it, `TOUCH_SCREEN_LANGUAGES`. **Refuses** a language a document of the
 * Touch is not offered, `touchLanguages`, which the toolkit's check refuses before a build.
 */
export function touchContextLanguage(language: string | undefined, held: unknown): string {

  const spoken = language ?? DEFAULT_LANGUAGE;

  if (!touchLanguages().includes(spoken)) {
    const offered = touchLanguages().join(', ');

    throw new ComposeRefusal(
      `the Harmony Touch is not offered the language ${spoken}: the languages a document states are ${offered}`,
    );
  }

  if (typeof held === 'string' && touchLanguageOfContext(held) === spoken) return held;

  return TOUCH_SCREEN_LANGUAGES[spoken]!;

}
