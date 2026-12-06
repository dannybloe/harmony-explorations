/**
 * **A screen entry's look, decision 53**: what an entry shows, a text, an icon or nothing, and what stands behind it, a
 * colour circle or nothing, two members a document states apart. The code that leans on it: `screenEntryLook`, which
 * every build and the takeover read an entry's defaults through; `setScreen` and `check`, which refuse or list what a
 * build cannot draw; the table of fields a build reads, which lists an icon or a circle as not read on a model whose
 * family draws text only; and `inkOn`, which chooses the ink a word on a circle is drawn in.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { buildFromRecipe, NotBuiltError, recipe, SCREEN_SYMBOL_KEYS } from '../../src/index.ts';
import { type Recipe, screenEntryLook } from '../../src/recipe/recipe.ts';
import type { Place } from '../../src/recipe/toolkit.ts';
import { contrastOf, inkOn } from '../../src/support/colour.ts';
import { ONE_CHOICES } from '../../src/families/harmony-one/choices.ts';
import '../../src/support/resources.node.ts';

const REFERENCES = new URL('../references/', import.meta.url);

/** A reference document, opened, so every device and activity has its id. */
const reference = (name: string): Recipe => recipe.open(JSON.parse(readFileSync(new URL(`${name}.json`, REFERENCES), 'utf8')));

/** The id a document gives the device of `name`. */
const idOf = (document: Recipe, name: string): string => document.devices.find((one) => one.name === name)!.id!;

/** A document with the LG TV's own screen stated as `screen`, written as it stands, past `setScreen`. */
function withLgScreen(document: Recipe, screen: readonly Record<string, unknown>[]): Recipe {

  const devices = document.devices.map((one) => (one.name === 'LG TV'
    ? { ...one, screen: screen.map((entry) => ({ device: 'LG TV', ...entry })) }
    : one));

  return { ...document, devices } as Recipe;

}

test('decision 53: an entry\'s look by default is a colour key\'s circle with its word, a symbol key\'s symbol with neither, and every other entry\'s text, each member stated standing apart', () => {

  const look = (entry: Record<string, unknown>, label = String(entry.command)) => screenEntryLook({ device: 'TV', command: '', ...entry } as never, label);

  assert.deepEqual(
    ['Red', 'green', 'YELLOW', 'Blue'].map((command) => look({ command })),
    [
      { shows: { text: 'Red' }, circle: 'red' },
      { shows: { text: 'green' }, circle: 'green' },
      { shows: { text: 'YELLOW' }, circle: 'yellow' },
      { shows: { text: 'Blue' }, circle: 'blue' },
    ],
  );
  assert.deepEqual(
    ['Triangle', 'Circle', 'Cross', 'Square'].map((command) => look({ command })),
    [
      { shows: { icon: 'triangle-outline' } },
      { shows: { icon: 'circle-outline' } },
      { shows: { icon: 'close' } },
      { shows: { icon: 'square-outline' } },
    ],
  );

  // The control: a command that is neither, and one that only contains a colour's name.
  assert.deepEqual(look({ command: 'Info' }), { shows: { text: 'Info' } });
  assert.deepEqual(look({ command: 'RedButton' }), { shows: { text: 'RedButton' } });

  // Each member stated stands apart from the other's default: a colour key showing an icon keeps its circle, one
  // stating none keeps its word; a symbol key given a label shows the label; any entry may take a circle.
  assert.deepEqual(look({ command: 'Red', icon: 'home' }), { shows: { icon: 'home' }, circle: 'red' });
  assert.deepEqual(look({ command: 'Red', circle: false }), { shows: { text: 'Red' } });
  assert.deepEqual(look({ command: 'Cross', label: 'X' }, 'X'), { shows: { text: 'X' } });
  assert.deepEqual(look({ command: 'Info', blank: true, circle: '#8040c0' }), { shows: 'nothing', circle: '#8040c0' });

});

test('decision 53: the symbol keys an application offers are the main entry\'s table, and each entry of one shows the icon the table names for it', () => {

  // The table an application reads to offer the four symbols, or to draw an entry the way a build will.
  assert.deepEqual(SCREEN_SYMBOL_KEYS, {
    triangle: 'triangle-outline',
    circle: 'circle-outline',
    cross: 'close',
    square: 'square-outline',
  });

  // Every entry of the table, by the word a catalogue names the command, in any case: its icon, no word, no circle.
  for (const [word, icon] of Object.entries(SCREEN_SYMBOL_KEYS)) {
    for (const command of [word, word.toUpperCase(), word[0]!.toUpperCase() + word.slice(1)]) {
      assert.deepEqual(screenEntryLook({ command }, command), { shows: { icon } }, command);
    }
  }

});

test('decision 53: a screen entry stating a text and an icon, a circle of no colour or nothing as anything but true is refused by setScreen, and the check lists such an entry and an icon outside the set where it stands', () => {

  const document = reference('one-test');
  const lg = idOf(document, 'LG TV');
  const owner = { device: lg };
  const refusal = (item: Record<string, unknown>): [string, Place] | undefined => {
    try {
      recipe.setScreen(document, owner, [{ device: lg, command: 'Red', ...item } as never]);
      return undefined;
    } catch (error) {
      if (!(error instanceof recipe.ChangeRefused)) throw error;
      return [error.reason, error.place];
    }
  };
  const here: Place = { kind: 'screen-item', owner, item: 0 };

  assert.deepEqual(refusal({ label: 'Rood', icon: 'home' }), ['invalid', here]);
  assert.deepEqual(refusal({ icon: 'home', blank: true }), ['invalid', here]);
  assert.deepEqual(refusal({ blank: false }), ['invalid', here]);
  assert.deepEqual(refusal({ circle: 'purple' }), ['invalid', here]);

  // The control: each of the members alone, and a circle by its colour.
  assert.equal(refusal({ icon: 'home' }), undefined);
  assert.equal(refusal({ blank: true, circle: '#8040c0' }), undefined);
  assert.equal(refusal({ circle: false }), undefined);

  // A document written past setScreen: the check lists the entry showing two things and the icon no set holds, each at
  // its entry, and says nothing of the entry next to them that states one icon of the set.
  const written = withLgScreen(document, [
    { command: 'Red', label: 'Rood', icon: 'home' },
    { command: 'Green', icon: 'no-such-icon-of-ours' },
    { command: 'Blue', icon: 'home', circle: 'yellow' },
  ]);
  const listed = recipe
    .check(written)
    .filter((one) => one.code === 'invalid' || one.code === 'unknown-icon')
    .map((one) => [one.code, one.place, one.message]);

  assert.deepEqual(listed, [
    [
      'invalid',
      { kind: 'screen-item', owner, item: 0 },
      'device LG TV\'s screen entry of Red states a text and an icon to show, and an entry shows one of a text, an icon or nothing',
    ],
    [
      'unknown-icon',
      { kind: 'screen-item', owner, item: 1 },
      'device LG TV\'s screen entry of Green shows the icon no-such-icon-of-ours, which is no icon of Material Design Icons',
    ],
  ]);

});

test('decision 53: the Harmony 650 draws text alone, so its check lists an entry\'s icon and circle as not read and its build refuses them as not built, while a circle stated false is read everywhere', () => {

  const document = reference('h650-test');
  const looks = withLgScreen(document, [
    { command: 'Netflix', icon: 'netflix' },
    { command: 'Home', circle: 'blue' },
    { command: 'Red', circle: false },
    { command: 'Info' },
  ]);
  const notRead = (one: Recipe) => recipe
    .check(one)
    // Not built, a code of its own, and each with the requirement the build waits on.
    .filter((problem) => problem.code === 'not-built' && problem.requirement !== undefined && /screen item/.test(problem.message))
    .map((problem) => problem.message);

  assert.deepEqual(notRead(looks), [
    'the document states the device LG TV\'s screen item 1\'s icon, which the Harmony 650\'s build does not read yet',
    'the document states the device LG TV\'s screen item 2\'s circle, which the Harmony 650\'s build does not read yet',
  ]);
  assert.throws(() => buildFromRecipe(looks, { builtAt: '2026-11-01T12:00:00' }), (error: unknown) => error instanceof NotBuiltError && error.requirement === 35);

  // The control: the same entries with neither an icon nor a circle other than false are read.
  const plain = withLgScreen(document, [{ command: 'Netflix' }, { command: 'Home' }, { command: 'Red', circle: false }, { command: 'Info' }]);
  assert.deepEqual(notRead(plain), []);

  // And on the Harmony One, whose family draws both, the first document lists nothing.
  const one = withLgScreen(reference('one-test'), [
    { command: 'Netflix', icon: 'netflix' },
    { command: 'Home', circle: 'blue' },
    { command: 'Red', circle: false },
    { command: 'Info' },
  ]);
  assert.deepEqual(notRead(one), []);

});

test('decision 53: a word on a circle takes whichever of the light ink and the dark one contrasts more with the circle, so on the Harmony One\'s shades red and blue carry white and green and yellow black', () => {

  const shades = Object.fromEntries(Object.entries(ONE_CHOICES.colourButtons).map(([name, one]) => [name, one.colour]));
  const inks = ['#ffffff', ONE_CHOICES.darkInk.ink];

  assert.deepEqual(
    Object.fromEntries(Object.entries(shades).map(([name, colour]) => [name, inkOn(colour, inks)])),
    { red: '#ffffff', green: '#000000', yellow: '#000000', blue: '#ffffff' },
  );

  // The contrasts behind it, to two places, which a change of shade moves: the light ink's and the dark one's.
  assert.deepEqual(
    Object.fromEntries(Object.entries(shades).map(([name, colour]) => [name, inks.map((ink) => contrastOf(colour, ink)!.toFixed(2))])),
    {
      red: ['5.12', '4.10'],
      green: ['2.88', '7.29'],
      yellow: ['1.71', '12.27'],
      blue: ['5.23', '4.01'],
    },
  );

  // The first ink given wins a tie, and a colour that is none is no answer.
  assert.equal(inkOn('#777777', ['#000000', '#000000']), '#000000');
  assert.equal(inkOn('purple', inks), undefined);

});
