/**
 * **The remote's own settings through the toolkit**: the question `settings`, the change `setSetting` and the
 * check, each judged by the model's family, `FamilySettings` in `src/families/settings.ts`, and the build that writes
 * them, `buildFromRecipe`.
 *
 * **What is claimed.**
 *
 * * **A Harmony Touch document builds whatever settings it states**, none, some or all: the family's default stands for
 *   every row not stated and a stated row stands over it, read back off the Settings document the build wrote. The
 *   defaults are the family's table, `TOUCH_SETTING_DEFAULTS`, whose source is held by
 *   `test/families/harmony-touch/touch-setting-defaults.test.ts`.
 * * **`settings` answers every row the build writes**, each with its value, whether that is the default, the default
 *   and the kind of value it takes; a value stated as text is answered as what it means, a value equal to the default
 *   is the person's, and every answer is the caller's own.
 * * **The change, the check and the build agree on every setting**, over every row of the table, a value inside its
 *   range at both ends and as text, a value outside it at both ends, of another kind and not whole, every row the build
 *   does not write yet and names the model does not have: `setSetting` refuses as `invalid`, not built with the row's
 *   requirement, or not on this model; `check` lists exactly one error at the setting, coded the same, not built being
 *   the check's `not-built` carrying the requirement; and the build refuses with the class an application
 *   catches, `ComposeError`, or `NotBuiltError` with the same requirement, and builds exactly where the other two say
 *   nothing.
 * * **A Harmony Touch document may state the least contrast its background colour is judged at**, `BackgroundContrast`,
 *   a number from 1 to 21 and the model's 4.5 where left out: the change, the check, the question and the build take a
 *   colour at the stated contrast and refuse it below, a contrast the stated colour does not give is refused in the
 *   colour's words, and the contrast is written into no document of the remote's.
 * * **The same holds for the Harmony One and the Harmony 650**, whose families state their settings too: the One's
 *   screen light, Remote Assistant at start and after an activity starts, sounds, sensitivity and clock, and the 600,
 *   650 and 700's glow time, tilt sensor and Remote Assistant, each over the empty configuration's reference; the One's
 *   two Remote Assistant switches and the 600, 650 and 700's on build, as the off form where the document holds no
 *   device. Neither family has a tour setting: the SDK offers the tour on no remote.
 *   `settings` answers each family's settings, the One's seven and the 650's three, the reference's stated values as the
 *   person's. How an interface shows each, its
 *   label and unit, is `toolkitsettingsshown.test.ts`'s.
 * * **A setting stated among the choices is refused, by the check and the build in the same words**, on the Harmony
 *   One and the Harmony 650: it is a choice the family does not make, a member of the 650's choices' `settings` among
 *   them, judged by the one reader the build reads the choices by, `Family.choicesRefusal`. A control removes that
 *   reader from the check and has to see the check pass what the build refuses.
 * * **On a model whose build reads no setting from a document**, the Harmony 350's, `settings` answers not built,
 *   and `setSetting` writes the document unjudged while `check` lists the field as one the build does not read.
 *
 * **The control**: one planted disagreement, a value the family's judgement is told to pass, has to be seen by the
 * agreement's comparison, so a comparison that cannot fail does not pass here.
 *
 * Scope: the Harmony Touch, the Harmony One and the Harmony 650, whose families state their settings, and the Harmony
 * 350 for a family that states none. No remote.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  buildFromRecipe, capabilitiesOf, carriesWhiteText, ComposeError, contrastWithWhite, encodePng, harmonyTouch, NotBuiltError, recipe,
  WHITE_TEXT_CONTRAST,
} from '../../src/node.ts';
import { TOUCH_SETTINGS } from '../../src/families/harmony-touch/settings.ts';
import { ONE } from '../../src/families/harmony-one/index.ts';
import { ONE_SETTINGS } from '../../src/families/harmony-one/settings.ts';
import { FOUR_SLOT_SETTINGS } from '../../src/families/harmony-600-650-700/settings.ts';
import type { FamilySettings } from '../../src/families/settings.ts';
import type { Recipe, RecipeSetting } from '../../src/recipe/recipe.ts';

type Json = any;
const REFERENCES = new URL('../references/', import.meta.url);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const reference = (name: string): Json => JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8'));

/** The references' invented account, John Doe's, which a Touch's documents carry. */
const ACCOUNT = reference('john-doe-account') as never;
const SOURCES = { builtAt: '2026-11-15T09:00:00', account: ACCOUNT };

/** The bench Touch's test setup as a document, with the settings given in place of the seven it states. */
function touchWith(settings: Readonly<Record<string, RecipeSetting>> | undefined): Recipe {
  const json = reference('touch-test');
  delete json.settings;
  if (settings !== undefined) json.settings = settings;
  return recipe.open(json);
}

/** A reference of a compiled family as a document, with the settings given in place of those it states. */
function referenceWith(name: string, settings: Readonly<Record<string, RecipeSetting>> | undefined): Recipe {
  const json = reference(name);
  delete json.settings;
  if (settings !== undefined) json.settings = settings;
  return recipe.open(json);
}

/** The Settings rows a build wrote, by name, each its first value, the one the remote reads; the backgrounds left out. */
function builtRows(document: Recipe): Record<string, string | null> {
  const built = buildFromRecipe(document, SOURCES);
  assert.equal(built.kind, 'documents');
  const rows = (built as Extract<typeof built, { kind: 'documents' }>).documents.Settings?.Settings;
  assert.ok(Array.isArray(rows), 'the build wrote a Settings with rows');
  return Object.fromEntries(rows.filter((row) => row.Name !== 'UserImages' && row.Name !== 'BackgroundImage').map((row) => [row.Name, row.Values?.[0] ?? null]));
}

/** The family's defaults as the text a row holds them in. */
const DEFAULT_ROWS = Object.fromEntries(TOUCH_SETTINGS.rows.map((row) => [row.name, String(row.default)]));

test('a Harmony Touch document builds with no setting stated, some or all: the family\'s default for every row not stated, a stated row over it', () => {
  assert.deepEqual(builtRows(touchWith(undefined)), DEFAULT_ROWS);
  assert.deepEqual(builtRows(touchWith({ ScreenTimeout: 30, TwelveHourClock: true })), { ...DEFAULT_ROWS, ScreenTimeout: '30', TwelveHourClock: 'true' });
  // The reference states all seven, each over its default, the timeout and the lock screen among them.
  const all = { TwelveHourClock: false, ScreenBrightness: 100, ScreenTimeout: 10, ScreenLockFlag: false, EditLock: false, KeyBrightness: 97, AccelFlag: true };
  assert.deepEqual(builtRows(touchWith(all)), Object.fromEntries(Object.entries(all).map(([name, value]) => [name, String(value)])));
  // The control: the defaults are not what a stated document builds, so the first comparison could fail.
  assert.notDeepEqual(builtRows(touchWith(all)), DEFAULT_ROWS);
  // Read back as the remote reads it: the timeout as stated and the brightness the family's 85.
  const read = harmonyTouch.readConfiguration((buildFromRecipe(touchWith({ ScreenTimeout: 30 }), SOURCES) as Json).documents).settings!;
  assert.deepEqual([read.screenTimeout.value, read.screenBrightness.value, read.screenLock.value], [30, 85, true]);
});

test('a background colour a document states is what the background is drawn as: Settings names a picture of its own, and the two pictures delivered are that colour alone', () => {

  /** The names Settings gives the background, and the pictures a build delivers. */
  const built = (document: Recipe) => {
    const out = buildFromRecipe(document, SOURCES) as Extract<ReturnType<typeof buildFromRecipe>, { kind: 'documents' }>;
    const rows = out.documents.Settings!.Settings as { Name: string; Values: string[] }[];
    return {
      named: ['UserImages', 'BackgroundImage'].map((name) => rows.find((row) => row.Name === name)!.Values[0]!),
      pictures: out.pictures as readonly { uri: string; png: Uint8Array }[],
    };
  };

  /** A picture of one colour, drawn here by the encoder alone: what the build's is held to, byte for byte. */
  const plain = (width: number, height: number, [r, g, b]: readonly number[]): Uint8Array => {
    const rgba = new Uint8Array(width * height * 4);
    for (let at = 0; at < rgba.length; at += 4) rgba.set([r!, g!, b!, 255], at);
    return encodePng(width, height, rgba, 4);
  };

  const ours = built(touchWith(undefined));
  const blue = built(touchWith({ BackgroundColour: '#102040' }));
  const green = built(touchWith({ BackgroundColour: '#0A3D1E' }));

  // The screen's picture at 240 by 320 and its twin at 60 by 80, each the colour alone.
  assert.deepEqual(blue.pictures.map((one) => Buffer.from(one.png)), [plain(240, 320, [0x10, 0x20, 0x40]), plain(60, 80, [0x10, 0x20, 0x40])].map((one) => Buffer.from(one)));
  assert.deepEqual(green.pictures.map((one) => Buffer.from(one.png)), [plain(240, 320, [0x0a, 0x3d, 0x1e]), plain(60, 80, [0x0a, 0x3d, 0x1e])].map((one) => Buffer.from(one)));

  // Settings names the picture delivered, both rows the same name, and the addresses end in it and in its twin's.
  for (const one of [ours, blue, green]) {
    assert.equal(one.named[0], one.named[1]);
    assert.ok(one.pictures[0]!.uri.endsWith(`/${one.named[0]}`));
    assert.ok(one.pictures[1]!.uri.endsWith(`/${one.named[0]!.replace(/\.png$/, '_small.png')}`));
  }

  // Each colour is a picture of its own, and none is the picture of ours: the control, that a colour changes anything.
  assert.equal(new Set([ours.named[0], blue.named[0], green.named[0]]).size, 3);
  assert.notDeepEqual(Buffer.from(ours.pictures[0]!.png), Buffer.from(blue.pictures[0]!.png));

  // Nothing else of the six documents moves with the colour.
  const six = (document: Recipe) => (buildFromRecipe(document, SOURCES) as Json).documents;
  const { Settings: _a, ...restOurs } = six(touchWith(undefined));
  const { Settings: _b, ...restBlue } = six(touchWith({ BackgroundColour: '#102040' }));
  assert.deepEqual(restBlue, restOurs);

});

test('a colour too light for white text is refused by the change in words that say how light, and a dark one is taken; the question an application asks while a person picks says the same', () => {

  const document = touchWith(undefined);

  assert.equal(recipe.setSetting(document, 'BackgroundColour', '#102040').document.settings!['BackgroundColour'], '#102040');
  assert.throws(
    () => recipe.setSetting(document, 'BackgroundColour', '#ffff00'),
    /BackgroundColour: #ffff00 is too light for the white text a Harmony Touch draws on its background, a contrast of 1\.1 to 1 where 4\.5 to 1 is the least taken/,
  );
  assert.throws(() => recipe.setSetting(document, 'BackgroundColour', 'blue'), /BackgroundColour takes a colour written #rrggbb/);

  // The measure: white on white 1 to 1, white on black 21 to 1, and the line between taken and refused at 4.5.
  assert.equal(contrastWithWhite('#ffffff'), 1);
  assert.equal(contrastWithWhite('#000000'), 21);
  assert.deepEqual(['#767676', '#777777'].map((colour) => [carriesWhiteText(colour), contrastWithWhite(colour)!.toFixed(2)]), [[true, '4.54'], [false, '4.48']]);
  assert.deepEqual(['#102040', '#ffff00', 'blue', '#12345'].map((colour) => carriesWhiteText(colour)), [true, false, false, false]);

  // The least contrast is a value handed in: the same grey passes at 4 to 1 and fails at 7 to 1. And the figure the
  // change refuses by is the one the model's capabilities state, so an application's picker and the change agree.
  assert.deepEqual([4, 4.5, 7].map((least) => carriesWhiteText('#777777', least)), [true, false, false]);
  assert.deepEqual([4, 4.5, 7].map((least) => carriesWhiteText('#595959', least)), [true, true, true]);
  const stated = capabilitiesOf('harmony-touch')!.properties.textOnBackground!;
  assert.deepEqual(stated, { colour: 'white', leastContrast: 4.5 });

  // The least asked where none is handed in is `WHITE_TEXT_CONTRAST`, the figure an application shows beside a picker
  // on a model whose capabilities state none of their own: the question without a least answers as the question
  // with it, on either side of the line, and the Touch's own figure is that one.
  assert.equal(WHITE_TEXT_CONTRAST, 4.5);
  assert.equal(stated.leastContrast, WHITE_TEXT_CONTRAST);
  for (const colour of ['#767676', '#777777']) {
    assert.equal(carriesWhiteText(colour), carriesWhiteText(colour, WHITE_TEXT_CONTRAST), colour);
    assert.equal(carriesWhiteText(colour), contrastWithWhite(colour)! >= WHITE_TEXT_CONTRAST, colour);
  }
  for (const colour of ['#767676', '#777777', '#102040', '#ffff00']) {
    let taken = true;
    try { recipe.setSetting(document, 'BackgroundColour', colour); } catch { taken = false; }
    assert.equal(taken, carriesWhiteText(colour, stated.leastContrast), colour);
  }

});

test('a document states the least contrast its background colour is judged at, from 1 to 21, which the change, the check, the question and the build all take, and which is written nowhere', () => {

  const document = touchWith(undefined);

  // Unstated, the model's 4.5: a grey of 4.48 to 1 is refused. Stated at 4 it is taken, and at 7 a grey of 4.54 is not.
  assert.throws(() => recipe.setSetting(document, 'BackgroundColour', '#777777'), /where 4\.5 to 1 is the least taken/);
  const atFour = recipe.setSetting(document, 'BackgroundContrast', 4).document;
  assert.equal(recipe.setSetting(atFour, 'BackgroundColour', '#777777').document.settings!['BackgroundColour'], '#777777');
  const atSeven = recipe.setSetting(document, 'BackgroundContrast', 7).document;
  assert.throws(
    () => recipe.setSetting(atSeven, 'BackgroundColour', '#767676'),
    /BackgroundColour: #767676 is too light for the white text a Harmony Touch draws on its background, a contrast of 4\.5 to 1 where 7 to 1 is the least taken/,
  );
  // At 1 every colour is taken, white among them; the least a document may state, as the colour's measure starts there.
  const atOne = recipe.setSetting(document, 'BackgroundContrast', 1).document;
  assert.equal(recipe.setSetting(atOne, 'BackgroundColour', '#ffffff').document.settings!['BackgroundColour'], '#ffffff');

  // A contrast the colour already stated does not give is refused, in the colour's words.
  const grey = recipe.setSetting(atFour, 'BackgroundColour', '#767676').document;
  assert.throws(
    () => recipe.setSetting(grey, 'BackgroundContrast', 7),
    /BackgroundContrast at 7: BackgroundColour: #767676 is too light .* where 7 to 1 is the least taken/,
  );
  assert.equal(recipe.setSetting(grey, 'BackgroundContrast', 4.5).document.settings!['BackgroundContrast'], 4.5);
  // Outside 1 to 21, as text, or of another kind: refused on its own name.
  for (const value of [0.5, 0, 22, '7', true] as RecipeSetting[]) {
    assert.throws(() => recipe.setSetting(document, 'BackgroundContrast', value), /BackgroundContrast takes a number from 1 to 21/, String(value));
  }

  // The check holds the pair together: both stated and agreeing, nothing; disagreeing, each is listed, naming the other.
  const atSetting = (stated: Recipe) => recipe.check(stated).filter((one) => one.place.kind === 'setting').map((one) => [one.code, one.message]);
  assert.deepEqual(atSetting(touchWith({ BackgroundColour: '#777777', BackgroundContrast: 4 })), []);
  const both = atSetting(touchWith({ BackgroundColour: '#767676', BackgroundContrast: 7 }));
  assert.deepEqual(both.map(([code]) => code), ['invalid', 'invalid']);
  assert.ok(both.every(([, message]) => /#767676 is too light .* where 7 to 1 is the least taken/.test(message!)), JSON.stringify(both));
  assert.deepEqual(atSetting(touchWith({ BackgroundColour: '#777777' })).map(([code]) => code), ['invalid']);

  // The question answers the stated contrast as the person's.
  const asked = recipe.settings(atSeven).find((one) => one.name === 'BackgroundContrast')!;
  assert.deepEqual([asked.value, asked.isDefault, asked.default], [7, false, 4.5]);

  // The build takes the colour at the stated contrast and refuses it at the model's, in the change's words.
  const pictures = (stated: Recipe) => (buildFromRecipe(stated, SOURCES) as Extract<ReturnType<typeof buildFromRecipe>, { kind: 'documents' }>).pictures!;
  assert.equal(pictures(touchWith({ BackgroundColour: '#777777', BackgroundContrast: 4 })).length, 2);
  assert.throws(() => buildFromRecipe(touchWith({ BackgroundColour: '#777777' }), SOURCES), (error: unknown) => error instanceof ComposeError
    && /#777777 is too light .* where 4\.5 to 1 is the least taken/.test(error.message));
  assert.throws(() => buildFromRecipe(touchWith({ BackgroundColour: '#767676', BackgroundContrast: 7 }), SOURCES), ComposeError);
  // Written nowhere: a document stating a contrast its colour gives builds what the one without it builds.
  const six = (stated: Recipe) => buildFromRecipe(stated, SOURCES);
  assert.deepEqual(six(touchWith({ BackgroundColour: '#102040', BackgroundContrast: 7 })), six(touchWith({ BackgroundColour: '#102040' })));
  assert.deepEqual(six(touchWith({ BackgroundContrast: 21 })), six(touchWith(undefined)));

  // Given back, the model's stands again.
  assert.equal(recipe.setSetting(atSeven, 'BackgroundContrast', 'default').document.settings, undefined);

});

test('settings answers every row the build writes, the default where none is stated and the person\'s value where one is, text read as what it means', () => {
  const answers = recipe.settings(touchWith(undefined));
  // Every row with its default, after them the background's colour, which has no value while none is stated, and
  // last the least contrast that colour is judged at, the model's 4.5 while none is stated.
  assert.deepEqual(answers.map((one) => [one.name, one.value, one.isDefault, one.default]), [
    ...TOUCH_SETTINGS.rows.map((row) => [row.name, row.default, true, row.default]),
    ['BackgroundColour', undefined, true, undefined],
    ['BackgroundContrast', 4.5, true, 4.5],
  ]);
  assert.deepEqual(answers.find((one) => one.name === 'BackgroundColour')!.takes, { kind: 'colour' });
  assert.deepEqual(answers.at(-1)!.takes, { kind: 'number', min: 1, max: 21 });
  const coloured = recipe.settings(touchWith({ BackgroundColour: '#102040' })).find((one) => one.name === 'BackgroundColour')!;
  assert.deepEqual([coloured.value, coloured.isDefault, coloured.default], ['#102040', false, undefined]);
  assert.deepEqual(answers.find((one) => one.name === 'ScreenTimeout')!.takes, { kind: 'whole number', min: 1, max: 30 });
  assert.deepEqual(answers.find((one) => one.name === 'EditLock')!.takes, { kind: 'yes or no', choices: [true, false] });
  // Stated: as text and as a value, and one equal to its default, which is still the person's.
  const stated = recipe.settings(touchWith({ ScreenTimeout: '30', EditLock: 'true', KeyBrightness: 35 }));
  const row = (name: string) => stated.find((one) => one.name === name)!;
  assert.deepEqual([row('ScreenTimeout').value, row('ScreenTimeout').isDefault], [30, false]);
  assert.deepEqual([row('EditLock').value, row('EditLock').isDefault], [true, false]);
  assert.deepEqual([row('KeyBrightness').value, row('KeyBrightness').isDefault, row('KeyBrightness').default], [35, false, 35]);
  // A value the build refuses is answered as the document states it, and a setting the model does not have is not
  // answered at all: `check` lists both.
  const wrong = recipe.settings(touchWith({ ScreenTimeout: 0, TouchSound: true }));
  assert.deepEqual([wrong.length, wrong.find((one) => one.name === 'ScreenTimeout')!.value], [9, 0]);
  // Every answer is the caller's own.
  const first = recipe.settings(touchWith(undefined));
  (first[0]!.takes as unknown as { choices: boolean[] }).choices.push(false);
  assert.deepEqual(recipe.settings(touchWith(undefined))[0]!.takes, { kind: 'yes or no', choices: [true, false] });
});

test('the Harmony One and the Harmony 650 answer their families\' settings, seven and four, a reference\'s stated values as the person\'s', () => {
  const answered = (name: string) => recipe.settings(recipe.open(reference(name))).map((one) => [one.name, one.value, one.isDefault, one.default]);
  assert.deepEqual(answered('one-test'), [['GlowTime', 10, false, 10], ['startupAssistant', false, false, false], ['activityAssistant', false, false, false], ['screenSounds', true, false, true], ['screenSensitivity', 0, false, 0], ['TwelveHourClock', true, false, true], ['BackgroundColour', undefined, true, undefined]]);
  assert.deepEqual(answered('h650-test'), [
    ['GlowTime', 20, false, 20],
    ['TiltSensor', true, false, true],
    ['RemoteAssistant', false, false, false],
    ['BackgroundColour', undefined, true, undefined],
  ]);
  // The control: with nothing stated each is its family's default, so the stated answers above could differ.
  assert.deepEqual(recipe.settings(referenceWith('one-empty', undefined)).map((one) => one.isDefault), [true, true, true, true, true, true, true]);
  const ranges = recipe.settings(referenceWith('h650-empty', undefined)).map((one) => one.takes);
  assert.deepEqual(ranges[0], { kind: 'whole number', min: 0, max: 65535 });
  assert.deepEqual(recipe.settings(referenceWith('one-empty', undefined))[0]!.takes, { kind: 'whole number', min: 1, max: 65535 });
});

test('on a model whose build reads no setting from a document, settings is not built, and setSetting writes what the check lists as not read', () => {
  for (const name of ['h350-test']) {
    const document = recipe.open(reference(name));
    assert.throws(() => recipe.settings(document), (error: unknown) => error instanceof NotBuiltError
      && error.contract === `recipe.settings for the ${document.model.name}`, name);
    const set = recipe.setSetting(document, 'Anything', 3).document;
    assert.equal(set.settings!['Anything'], 3, name);
    const listed = recipe.check(set).filter((one) => one.message.includes('settings'));
    assert.deepEqual(listed.map((one) => [one.severity, one.code, one.place]), [['error', 'not-built', { kind: 'document' }]], name);
  }
  // A model no family serves answers not built from both.
  const h525 = { ...recipe.create({ name: 'Harmony One', skin: 54 }), model: { name: 'Harmony 525' } } as Recipe;
  assert.throws(() => recipe.settings(h525), (error: unknown) => error instanceof NotBuiltError);
  assert.throws(() => recipe.setSetting(h525, 'ScreenTimeout', 30), (error: unknown) => error instanceof NotBuiltError);
});

/** One answer of the three, in a form the three can be compared in: ok, a reason, or not built. */
// 'refused' is said by the build alone, which refuses a value and a name alike; the change and the check tell them apart.
type Said = 'ok' | 'invalid' | 'not-on-this-model' | 'refused' | 'not built';

/** What `setSetting` says of a setting. */
function changeSays(document: Recipe, name: string, value: RecipeSetting): Said {
  try {
    recipe.setSetting(document, name, value);
    return 'ok';
  } catch (error) {
    if (error instanceof recipe.ChangeRefused) {
      assert.deepEqual(error.place, { kind: 'setting', setting: name });
      return error.reason as Said;
    }
    if (error instanceof NotBuiltError) return 'not built';
    throw error;
  }
}

/** What the check says of a document stating the setting, at the setting's place: nothing, or exactly one error. */
function checkSays(document: Recipe): Said {
  const at = recipe.check(document).filter((one) => one.place.kind === 'setting');
  if (at.length === 0) return 'ok';
  assert.equal(at.length, 1, JSON.stringify(at));
  const [one] = at;
  assert.equal(one!.severity, 'error');
  // Not built is a code of its own: the sentence names no requirement number.
  assert.doesNotMatch(one!.message, /\bR[0-9]+\b/);
  if (one!.code === 'not-built') return 'not built';
  return one!.code as Said;
}

/** What the build says of the same document. */
function buildSays(document: Recipe): Said {
  try {
    buildFromRecipe(document, SOURCES);
    return 'ok';
  } catch (error) {
    if (error instanceof NotBuiltError) return 'not built';
    // The family's refusal, of either reason: the build does not tell the two apart, the change and the check do.
    if (error instanceof ComposeError) return 'refused';
    throw error;
  }
}

/** Every case the agreement is held over: each row's values in and out of its range, the rows not built, names the model lacks. */
function cases(family: FamilySettings): [string, RecipeSetting][] {
  const out: [string, RecipeSetting][] = [];
  for (const row of family.rows) {
    if (row.takes.kind === 'yes or no') out.push([row.name, true], [row.name, false], [row.name, 'true'], [row.name, 'false'], [row.name, 1], [row.name, 'yes']);
    else if (row.takes.kind === 'whole number') {
      const { min, max } = row.takes;
      out.push([row.name, min], [row.name, max], [row.name, String(max)], [row.name, min - 1], [row.name, max + 1], [row.name, min + 0.5], [row.name, true], [row.name, 'ten']);
    }
  }
  // A colour: two dark enough for white text, one too light, and three that are no colour written #rrggbb.
  for (const colour of family.colours ?? []) {
    const { name } = colour;
    out.push([name, '#102040'], [name, '#000000'], [name, '#ffff00'], [name, 'blue'], [name, '#12345'], [name, 5]);
  }
  // A limit: both ends and one between taken, and outside both ends, as text and of another kind refused.
  for (const limit of family.limits ?? []) {
    if (limit.takes.kind !== 'number') continue;
    const { min, max } = limit.takes;
    out.push([limit.name, min], [limit.name, max], [limit.name, (min + max) / 2], [limit.name, min - 0.5], [limit.name, max + 1], [limit.name, String(max)], [limit.name, true]);
  }
  for (const name of family.notBuilt) out.push([name, true]);
  out.push(['IsWiFiEnabled', true], ['TouchSound', true], ['constructor', 1]);
  return out;
}

/**
 * The three answers over every case, and the cases where they do not agree, each case a document from `document` with
 * that one setting stated: the Touch's test setup by default, or a compiled family's reference.
 */
function disagreements(
  family: FamilySettings,
  document: (settings: Readonly<Record<string, RecipeSetting>> | undefined) => Recipe = touchWith,
): { counted: Record<string, number>; differing: string[] } {

  const counted: Record<string, number> = {};
  const differing: string[] = [];
  const base = document(undefined);
  for (const [name, value] of cases(family)) {
    const change = changeSays(base, name, value);
    const stated = document({ [name]: value });
    const check = checkSays(stated);
    const build = buildSays(stated);
    counted[change] = (counted[change] ?? 0) + 1;
    const buildAgrees = change === 'ok' || change.startsWith('not built') ? build === change : build === 'refused';
    if (change !== check || !buildAgrees) differing.push(`${name} ${JSON.stringify(value)}: change ${change}, check ${check}, build ${build}`);
  }
  return { counted, differing };

}

test('the change, the check and the build agree on every setting: every row in and out of its range, every row not built, names the model lacks', () => {
  const { counted, differing } = disagreements(TOUCH_SETTINGS);
  assert.deepEqual(differing, []);
  // Four yes or no rows of four values taken and two refused, three number rows of three taken and five refused, the
  // background's colour with two taken and four refused, its least contrast with three taken and four refused; five
  // rows not built, two of them the look's; three names the model does not have.
  assert.deepEqual(counted, { ok: 30, invalid: 31, 'not built': 5, 'not-on-this-model': 3 });
});

test('the change, the check and the build agree on every setting of the Harmony One and the Harmony 650 too', () => {
  const one = disagreements(ONE_SETTINGS, (settings) => referenceWith('one-empty', settings));
  assert.deepEqual(one.differing, []);
  // The light of two values taken and six refused, its text among them since a configuration holds a number; the
  // Remote Assistant at start and after an activity starts both ways, and four refused each; the screen's sounds both
  // ways, and four refused; the
  // sensitivity at both ends of 0 to 5 taken, and six refused as the light's are; the clock's twelve hours and twenty
  // four both taken, and four refused; the background's colour with two taken and four refused, as the Touch's; three
  // names the One does not have.
  assert.deepEqual(one.counted, { ok: 14, invalid: 32, 'not-on-this-model': 3 });
  const four = disagreements(FOUR_SLOT_SETTINGS, (settings) => referenceWith('h650-empty', settings));
  assert.deepEqual(four.differing, []);
  // The glow time from 0; the tilt sensor and the Assistant both ways; the background's colour with two taken and four
  // refused, as the One's; every value of each built.
  assert.deepEqual(four.counted, { ok: 8, invalid: 18, 'not-on-this-model': 3 });
});

/**
 * What the check and the build say of a reference whose choices `change` alters: the check's errors, each its code and
 * message, and the build's refusal as its message, or `built`.
 */
function choicesVerdicts(name: string, change: (choices: Json) => void): { readonly check: string[]; readonly build: string } {
  const json = reference(name);
  change(json.choices);
  const document = recipe.open(json);
  const check = recipe.check(document)
    .filter((one) => one.severity === 'error')
    .map((one) => `${one.code}: ${one.message}`);

  try {
    buildFromRecipe(document, SOURCES);
    return { check, build: 'built' };
  } catch (error) {
    if (!(error instanceof ComposeError)) throw error;
    return { check, build: error.message };
  }
}

test('a setting stated among the choices is refused by the check and the build alike, in the build\'s words', () => {
  // Each at its default, so only where it is stated is wrong; and a name no family makes, refused by the same reader.
  const one: Record<string, unknown> = {
    screenLightSeconds: 10,
    startupAssistant: false,
    screenSounds: true,
    screenSensitivity: 0,
    twelveHourClock: true,
    screenLight: 10,
  };
  for (const [member, value] of Object.entries(one)) {
    const said = `the Harmony One makes no choice called ${member}`;
    assert.deepEqual(choicesVerdicts('one-empty', (choices) => { choices[member] = value; }), { check: [`invalid: ${said}`], build: said }, member);
  }
  for (const member of ['glowTime', 'tiltSensor', 'remoteAssistant']) {
    const said = `settings has no ${member}`;
    assert.deepEqual(choicesVerdicts('h650-empty', (choices) => { choices.settings[member] = false; }), { check: [`invalid: ${said}`], build: said }, member);
  }
  // The references as they are: nothing said, and built.
  assert.deepEqual(choicesVerdicts('one-empty', () => {}), { check: [], build: 'built' });
  assert.deepEqual(choicesVerdicts('h650-empty', () => {}), { check: [], build: 'built' });
});

test('the tour stated in a document is refused, on or off, on the Harmony 650 and the Harmony One, so every build leaves it off', () => {
  // The SDK offers the tour on no remote: the 650's choices' settings have no member for it, and the form a compile
  // of Logitech's shows is only read, `WiringSettings.tourShown`; the One has no such setting and no such choice.
  for (const value of [true, false]) {

    const one = referenceWith('one-empty', { welcomeTour: value });
    assert.throws(() => buildFromRecipe(one, SOURCES), (error: unknown) => (
      error instanceof ComposeError && /a Harmony One has no setting welcomeTour/.test(error.message)
    ), String(value));

    const chosen = 'the Harmony One makes no choice called welcomeTour';
    const oneVerdicts = choicesVerdicts('one-empty', (choices) => {
      choices.welcomeTour = value;
    });

    assert.deepEqual(oneVerdicts, { check: [`invalid: ${chosen}`], build: chosen }, String(value));

    const said = 'settings has no tourShown';
    const verdicts = choicesVerdicts('h650-empty', (choices) => {
      choices.settings.tourShown = value;
    });

    assert.deepEqual(verdicts, { check: [`invalid: ${said}`], build: said }, String(value));
  }
});

test('the control: a check that does not ask the family\'s reader of the choices is seen to pass what the build refuses', () => {
  const held = Object.getOwnPropertyDescriptor(ONE, 'choicesRefusal')!;
  Object.defineProperty(ONE, 'choicesRefusal', { get: () => undefined, configurable: true });
  try {
    const said = 'the Harmony One makes no choice called screenLightSeconds';
    assert.deepEqual(choicesVerdicts('one-empty', (choices) => { choices.screenLightSeconds = 10; }), { check: [], build: said });
  } finally {
    Object.defineProperty(ONE, 'choicesRefusal', held);
  }
});

test('the control: on the Harmony One too, a light the change is told to take while the build refuses it is a disagreement', () => {
  // The family's judgement as the registry hands it to the change and the check, made to pass a light of 0; the build
  // judges by the family's own table, which still refuses it.
  const lenient: FamilySettings = {
    ...ONE_SETTINGS,
    refusedValue: (name, value) => (name === 'GlowTime' && value === 0 ? undefined : ONE_SETTINGS.refusedValue(name, value)),
  };
  const held = Object.getOwnPropertyDescriptor(ONE, 'settings')!;
  Object.defineProperty(ONE, 'settings', { get: () => lenient, configurable: true });
  try {
    assert.deepEqual(disagreements(lenient, (settings) => referenceWith('one-empty', settings)).differing, ['GlowTime 0: change ok, check ok, build refused']);
  } finally {
    Object.defineProperty(ONE, 'settings', held);
  }
});

test('the control: a value the change is told to take while the build refuses it is seen as a disagreement', () => {
  // The family's judgement, made to pass a timeout of 0 that the build's own check still refuses.
  const lenient: FamilySettings = {
    ...TOUCH_SETTINGS,
    refusedValue: (name, value) => (name === 'ScreenTimeout' && value === 0 ? undefined : TOUCH_SETTINGS.refusedValue(name, value)),
  };
  const toldToPass = cases(lenient).filter(([name, value]) => name === 'ScreenTimeout' && value === 0);
  assert.equal(toldToPass.length, 1);
  // The change and the check read the family through the registry, so the lenient table reaches them only by being
  // that family's; it is put there for this one comparison and taken back after it.
  const held = Object.getOwnPropertyDescriptor(harmonyTouch.HARMONY_TOUCH_FAMILY, 'settings')!;
  Object.defineProperty(harmonyTouch.HARMONY_TOUCH_FAMILY, 'settings', { get: () => lenient, configurable: true });
  try {
    assert.deepEqual(disagreements(lenient).differing, ['ScreenTimeout 0: change ok, check ok, build refused']);
  } finally {
    Object.defineProperty(harmonyTouch.HARMONY_TOUCH_FAMILY, 'settings', held);
  }
  assert.deepEqual(disagreements(TOUCH_SETTINGS).differing, []);
});

test('a setting given back is judged by nothing, so a document holding one the model refuses can be put right', () => {
  const holding = touchWith({ ScreenTimeout: 0, TouchSound: true, HapticFlag: true });
  let document = holding;
  for (const name of ['ScreenTimeout', 'TouchSound', 'HapticFlag']) document = recipe.setSetting(document, name, 'default').document;
  assert.equal(document.settings, undefined);
  assert.deepEqual(recipe.check(document).filter((one) => one.place.kind === 'setting'), []);
  assert.equal(recipe.check(holding).filter((one) => one.place.kind === 'setting').length, 3);
});
