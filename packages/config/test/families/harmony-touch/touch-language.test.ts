/**
 * **The Harmony Touch's screen language, from the document into the Context**, R94 and decision 49: a document states
 * a language, the Touch's family offers the languages its firmware words its screens in that are written in Latin
 * letters, and the build writes the one stated into the Context's `Language` in the form Logitech's client writes it.
 *
 * **What the code leans on, and where it was read.**
 *
 * * **The screens' words are the firmware's, one file per language, chosen by the Context.** In the 4.15.330 root file
 *   system the screens' common folder holds thirteen files of words named by a language code, `strings_<code>.lua`:
 *   da, de, en, es, fi, fr, it, nb, nl, pl, pt, ru and sv. The screens' loader reads the file of the language set and
 *   puts English beneath it for every word it lacks (`parseTokenfile` in `draws/render.lua`), and the language set is
 *   the part of the Context's `Language` before its hyphen, matched greedily, so before the last hyphen
 *   (`loadRemoteContext` in `appscommon/harmony.lua`), read again when a sync reaches its status 200 and when it
 *   ends. A sync's own `setup.setlanguage` sets the same part the same way and stores nothing; this library sends no
 *   such request, so the Context alone carries the language. Read in the firmware.
 * * **The thirteen as Logitech's client writes them.** MyHarmony's remote language picker (search term
 *   `RemoteLanguagePickerViewModel`) offers the culture names of its host page's `languages` start parameter, split at
 *   each bar, and keeps the one chosen by its culture name as the account's remote language, the same value it hands
 *   the remote in its sync preamble; it opens the picker before a sync while the account holds none, preselecting the
 *   computer's own culture, and its list, and the defaults of its start parameter and of its picker, write English as
 *   `en-US`, which is also the remote's own default for that preamble request. The host page in the lab's copy of
 *   the client lists exactly thirteen culture names, the values of `TOUCH_SCREEN_LANGUAGES`, one per firmware file and
 *   with the same language parts. **The country
 *   is the client's pairing, never the account's**: the account's country goes in the Context's `CountryCode` and the
 *   preamble's own country parameter, and the picker changes neither, nor the Context's `Locale` or the remote's
 *   `KeyboardLocale`, which the client never sets from it. That the service copies the account's remote language into
 *   the Context's `Language` is not in the client: every recorded Context and account here says `en-US` for both, which
 *   is consistent with it and settles nothing. Stated by Logitech, in their client.
 * * **Offered: twelve.** The requirement is the fixed words in a language of the person's choice written in Latin
 *   letters; Russian is the one of the thirteen in another script, so the table holds it, for a takeover to read, and
 *   the family does not offer it.
 *
 * **What this file holds**, each with its control:
 *
 * 1. the twelve offered, English first and Russian not, on the model's capabilities, by the toolkit's change and by its
 *    check, the control being Russian refused by both and a language of no file at all refused alike;
 * 2. the Context carrying each offered language's string and every other document unchanged, the control being the
 *    document in English: stated or not, its Context keeps the account's own English, `en-GB`, so the reference
 *    builds to its fingerprint, and an account in Dutch is given `en-US`, the client's English;
 * 3. the build refusing a language not offered when a document reaches it past the check, Russian, as a field it does
 *    not read, and the Context's writer refusing it as well, with Dutch built beside it as the control;
 * 4. a takeover round trip, Dutch out and back, English read as no language stated, and Russian said as left out, the
 *    control being the same documents with the Context in Dutch, which leave nothing about the language;
 * 5. the table held to the client's list and the firmware's files in the lab, with a control table that differs in one
 *    code and is found to.
 *
 * **What it does not settle**: what the screens show, which a run on a unit says: one language synced and seen.
 * **Which architectures**: the Harmony Touch alone, firmware 4.15.330; it reports 17, Logitech's templates file it
 * under 18.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { LAB, skipWithoutLab } from '@freeharmony-sdk/lab';

import '../../../src/support/resources.node.ts';
import {
  beginTakeover,
  buildFromRecipe,
  capabilitiesOf,
  finishTakeover,
  NotBuiltError,
  readRecipe,
  recipe,
  type Recipe,
} from '../../../src/node.ts';
import { carriedCatalogue } from '../../../src/catalogue/carried.ts';
import { ComposeRefusal } from '../../../src/families/harmony-touch/compose.ts';
import type { SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { buildTouchDocuments, type TouchAccount } from '../../../src/families/harmony-touch/fromnothing.ts';
import {
  TOUCH_SCREEN_LANGUAGES,
  touchContextLanguage,
  touchLanguageOfContext,
  touchLanguages,
} from '../../../src/families/harmony-touch/language.ts';

const FOLDER = fileURLToPath(new URL('../../references/', import.meta.url));
const BUILT_AT = '2026-12-03T09:00:00';
const TOUCH = { name: 'Harmony Touch' } as const;
const WHOLE = { kind: 'document' };

/** The invented account of the references, whose Context says `en-GB`. */
const JOHN_DOE = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as TouchAccount;

/** The reference account with its Context's language replaced. */
function accountIn(language: string): TouchAccount {
  return {
    ...JOHN_DOE,
    context: {
      ...JOHN_DOE.context,
      Language: language,
    },
  };
}

/** The Touch's reference document, opened as an application opens it. */
function reference(): Recipe {
  return recipe.open(JSON.parse(readFileSync(join(FOLDER, 'touch-test.json'), 'utf8')) as Recipe);
}

/** The documents a document builds through the route an application calls, with `account`. */
function documentsOf(document: Recipe, account: TouchAccount = JOHN_DOE): SyncDocuments {

  const built = buildFromRecipe(document, { builtAt: BUILT_AT, account });
  assert.equal(built.kind, 'documents');

  return (built as { documents: SyncDocuments }).documents;

}

/** The six documents but the Context, as JSON, to compare with those of another language. */
function allButContext(documents: SyncDocuments): string {

  const { Context: _, ...rest } = documents;

  return JSON.stringify(rest);

}

/** The reason and place of a change the toolkit refused, or undefined where it was made. */
function refused(call: () => unknown): [string, unknown] | undefined {
  try {
    call();
    return undefined;
  } catch (error) {
    if (!(error instanceof recipe.ChangeRefused)) throw error;
    return [error.reason, error.place];
  }
}

/** The check's problems that are about the language. */
function languageProblems(document: Recipe): string[] {
  return recipe
    .check(document)
    .filter((one) => /language/.test(one.message))
    .map((one) => `${one.severity} ${one.code} ${one.message}`);
}

const TWELVE = ['en', 'da', 'de', 'es', 'fi', 'fr', 'it', 'nb', 'nl', 'pl', 'pt', 'sv'];

test('the Touch offers the twelve languages of its screens written in Latin letters, English first, and not Russian, by its capabilities, the toolkit\'s change and its check', () => {

  assert.deepEqual(touchLanguages(), TWELVE);
  assert.deepEqual(capabilitiesOf('harmony-touch')!.properties.languages, TWELVE);
  // Russian is in the table, a takeover reads it, and is the one of the thirteen left out.
  assert.deepEqual(
    Object.keys(TOUCH_SCREEN_LANGUAGES).filter((code) => !TWELVE.includes(code)),
    ['ru'],
  );

  const document = reference();
  const offered = TWELVE.join(', ');

  for (const code of TWELVE) {
    const stated = recipe.setLanguage(document, code).document;

    assert.equal(stated.language, code);
    assert.deepEqual(languageProblems(stated), [], code);
  }

  // The control: Russian, and a language the screens have no file of, are refused by the change and listed by the
  // check, in the sentence the change says, and as a language the build does not read, which it refuses as not built.
  for (const code of ['ru', 'ja']) {
    assert.deepEqual(refused(() => recipe.setLanguage(document, code)), ['not-on-this-model', WHOLE], code);

    const opened = recipe.open({ ...JSON.parse(JSON.stringify(document)), language: code });

    assert.deepEqual(languageProblems(opened), [
      `error not-on-this-model a Harmony Touch does not take the language ${code}: the languages a document states are ${offered}`,
      'error not-on-this-model the document states the remote\'s language, which the Harmony Touch\'s build does not read yet',
    ]);
  }

});

test('the Context carries each offered language as Logitech\'s client writes it and no other document changes, while English keeps the account\'s own English', () => {

  const document = reference();
  const english = documentsOf(document);

  // The control: the account's own English is kept, stated or not, so the reference builds as it did before a
  // language was written, its fingerprint held by `references.test.ts`.
  assert.equal(english.Context?.Language, 'en-GB');
  assert.deepEqual(documentsOf(recipe.setLanguage(document, 'en').document), english);

  for (const code of TWELVE.filter((one) => one !== 'en')) {
    const built = documentsOf(recipe.setLanguage(document, code).document);

    assert.equal(built.Context?.Language, TOUCH_SCREEN_LANGUAGES[code], code);
    assert.equal(allButContext(built), allButContext(english), code);

    // The Context's other fields are the account's, in the same order.
    const { Language: _, ...context } = built.Context as Record<string, unknown>;
    const { Language: __, ...before } = english.Context as Record<string, unknown>;

    assert.deepEqual(Object.entries(context), Object.entries(before), code);
  }

  assert.deepEqual(
    TWELVE.map((code) => TOUCH_SCREEN_LANGUAGES[code]),
    ['en-US', 'da-DK', 'de-DE', 'es-ES', 'fi-FI', 'fr-FR', 'it-IT', 'nb-NO', 'nl-NL', 'pl-PL', 'pt-PT', 'sv-SE'],
  );

  // An account already speaking the document's language keeps its own string; one speaking another is given the
  // document's in the client's form, English as `en-US`.
  assert.equal(documentsOf(recipe.setLanguage(document, 'nl').document, accountIn('nl-BE')).Context?.Language, 'nl-BE');
  assert.equal(documentsOf(document, accountIn('nl-NL')).Context?.Language, 'en-US');
  assert.equal(documentsOf(document, accountIn('ru-RU')).Context?.Language, 'en-US');

});

test('a language the Touch is not offered is refused by its build where a document reaches it past the check, Russian, and an offered one built', () => {

  // Read as a recipe, past the toolkit's check, as a caller holding a document of its own might hand it in.
  const stating = (language: string): Recipe => readRecipe({ ...JSON.parse(JSON.stringify(reference())), language });
  const build = (language: string) => buildTouchDocuments(stating(language), {
    archive: carriedCatalogue(stating(language))!,
    account: JOHN_DOE,
  });

  // The build's guard refuses it first, as a field its family does not read, naming the requirement.
  assert.throws(
    () => build('ru'),
    (error) => error instanceof NotBuiltError && error.requirement === 94 && /the remote's language/.test(error.message),
  );
  // And the Context's writer refuses it too, for a caller that reaches it without the guard.
  assert.throws(
    () => touchContextLanguage('ru', 'en-US'),
    (error) => error instanceof ComposeRefusal && /not offered the language ru/.test(error.message),
  );

  // The control: Dutch builds through the same route.
  assert.equal(build('nl').Context?.Language, 'nl-NL');

});

test('a takeover reads the screens\' language back into the document: Dutch out and back, English as none stated, and Russian said as left out', () => {

  const takenOver = (documents: SyncDocuments) => finishTakeover(
    beginTakeover({
      kind: 'documents',
      model: TOUCH.name,
      documents,
    }),
    { model: TOUCH, devices: [] },
  );
  const aboutLanguage = (left: readonly { readonly left: string }[]) => left.filter((one) => 'field' in one && one.field === 'Language');

  // Dutch: built, taken over, stated, and built again to the same Context.
  const dutch = documentsOf(recipe.setLanguage(reference(), 'nl').document);
  const back = takenOver(dutch);

  assert.equal(back.document.language, 'nl');
  assert.deepEqual(aboutLanguage(back.left), []);
  assert.equal(documentsOf(back.document).Context?.Language, 'nl-NL');

  // English, the account's `en-GB`: no language stated, and the build keeps the account's string.
  const english = takenOver(documentsOf(reference()));

  assert.ok(!('language' in english.document));
  assert.equal(documentsOf(english.document).Context?.Language, 'en-GB');

  // Russian: the screens speak it, a document cannot state it, so it is said, and a build writes English.
  const russian = JSON.parse(JSON.stringify(dutch)) as SyncDocuments;
  (russian.Context as Record<string, unknown>)['Language'] = 'ru-RU';
  const left = takenOver(russian);

  assert.ok(!('language' in left.document));
  assert.deepEqual(aboutLanguage(left.left), [{ left: 'field-not-stated', field: 'Language' }]);

  // The control: the same documents in Dutch leave nothing about the language.
  (russian.Context as Record<string, unknown>)['Language'] = 'nl-NL';
  assert.deepEqual(aboutLanguage(takenOver(russian).left), []);

  // The part before the last hyphen, as the screens match it, and nothing where there is no hyphen.
  assert.equal(touchLanguageOfContext('pt-PT'), 'pt');
  assert.equal(touchLanguageOfContext('x-en-US'), 'x-en');
  assert.equal(touchLanguageOfContext('en'), undefined);
  assert.equal(touchLanguageOfContext(null), undefined);

});

/** The client's host page in the lab, whose start parameters list the remote languages it offers. */
const HOST_PAGE = 'software/MyHarmony/AppFiles/temp/data/f_000012';

/** The firmware's folder of the screens' words, in the lab's copy of the 4.15.330 root file system. */
const WORDS = 'work/touch-firmware/rootfs-copy/opt/luadraws/appscommon/locale';

/**
 * What differs between a table of languages and the two sources: the client's culture names that the table's values
 * are not, and the reverse, and the firmware's file codes that the table's codes are not, and the reverse, each
 * sorted; empty where they agree.
 */
function differences(table: Readonly<Record<string, string>>, cultures: readonly string[], files: readonly string[]): string[] {

  const values = Object.values(table);
  const codes = Object.keys(table);

  return [
    ...cultures.filter((one) => !values.includes(one)).map((one) => `the client offers ${one}`),
    ...values.filter((one) => !cultures.includes(one)).map((one) => `the client does not offer ${one}`),
    ...files.filter((one) => !codes.includes(one)).map((one) => `the firmware has words in ${one}`),
    ...codes.filter((one) => !files.includes(one)).map((one) => `the firmware has no words in ${one}`),
  ].sort();

}

test('the table is the client\'s thirteen culture names and the firmware\'s thirteen files of words, one language each', skipWithoutLab(), () => {

  const page = join(LAB!, HOST_PAGE);
  const words = join(LAB!, WORDS);

  assert.ok(existsSync(page), `${HOST_PAGE} is in the lab`);
  assert.ok(existsSync(words), `${WORDS} is in the lab`);

  // The `languages` start parameter: culture names joined by bars, up to the next comma.
  const listed = /[,"]languages=([^,"]*)/.exec(readFileSync(page, 'latin1'));
  assert.ok(listed !== null, 'the host page states the remote languages');

  const cultures = listed[1]!.split('|');
  const files = readdirSync(words)
    .map((name) => /^strings_([a-z]+)\.lua$/.exec(name)?.[1])
    .filter((code): code is string => code !== undefined);

  assert.equal(cultures.length, 13);
  assert.equal(files.length, 13);
  // Each culture's language part names a file, so the screens load the file of the language the client chose.
  assert.deepEqual(cultures.map((one) => touchLanguageOfContext(one)).sort(), [...files].sort());
  assert.deepEqual(differences(TOUCH_SCREEN_LANGUAGES, cultures, files), []);

  // The control: a table writing Norwegian under another code, as an ISO list might, is found on both sides.
  const { nb: _, ...withoutNb } = TOUCH_SCREEN_LANGUAGES;

  assert.deepEqual(differences({ ...withoutNb, no: 'no-NO' }, cultures, files), [
    'the client does not offer no-NO',
    'the client offers nb-NO',
    'the firmware has no words in no',
    'the firmware has words in nb',
  ]);

});
