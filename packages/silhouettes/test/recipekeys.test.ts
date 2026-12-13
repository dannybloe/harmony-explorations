/**
 * **The words a family offers a document for its keys are the drawing's words for the same keys.**
 *
 * A recipe names a key a person chose otherwise by Logitech's word for it, `RecipeKey` in the codec, and the family
 * that builds for the model turns the word into its own scan, `Family.recipeKeys`. An application finds and colours
 * the key on the drawing by the same word, `data-name`. So the two have to agree: a family word that is the drawing's
 * word for another key would have a person click Mute and the build bind another key.
 *
 * **Why the test is here and not in the codec.** The codec may not depend on this package, which depends on the
 * codec for development only, the `architecture` skill's package table; so the comparison sits on the drawing's side
 * and asks the codec's main entry for the family, through the registry, as an application would.
 *
 * **What is claimed, for the Harmony One.** Of its 37 words, 36 name the key the drawing carries at the same scan,
 * `data-scan`; the 37th, `Enter`, is a key the drawing names and carries no scan for, and its scan, 13, is argued in
 * the family's table, `families/harmony-one/recipekeys.ts`. No word names a key the drawing does not have, and none
 * names another key than the drawing's at its scan. The other way round, every keypad key the drawing gives a scan is a
 * key the family offers. Counts exact.
 *
 * **And for the Harmony 600, 650 and 700**, one family and three drawings: each of its 41 words names the key each
 * drawing carries at the same scan, `Enter` among them, whose 54 the family's table argues from Logitech's compiler,
 * `families/harmony-600-650-700/recipekeys.ts`, and the drawing from its column on the 665. Every keypad key a drawing
 * gives a scan is one the family offers but All Off, seen in a run; the keys of the screen a drawing gives a scan, Help,
 * the corners, the centre key and the activity keys, are in no map this family lets a person choose.
 *
 * **And for the Harmony 300 and 350**, one family and two printings, whose words are turned into scans on the printing
 * a configuration states, so each drawing is compared with the words the family gives its skin. The Harmony 350, skin
 * 104: of 49 words, 48 name the key the drawing carries at the same scan, and the 49th, `Dvr`, is a key the drawing
 * names and carries no scan for, since no press has decided it; its scan, 16, rests on configurations and is argued in
 * the family's table, `families/harmony-300-350/recipekeys.ts`. The European Harmony 300, skin 79: of 46 words, 44 at
 * the drawing's own scan, and `UpArrow` and `DownArrow` keys the drawing names and carries no scan for, their scans,
 * 25 and 26, resting on configurations as DVR's does. On both, the keypad keys the drawing gives a scan and the family offers no word for are the four
 * device keys and Watch TV, which the key table binds and no device's map. The US Harmony 300, skin 78, has no word.
 *
 * **And the device keys of the Harmony 300 and 350**, which a document does not choose a command for but puts a device
 * on, `ModelProperties.deviceKeys` in the codec's `capabilitiesOf`, and which `recipe.keyNames` lists as keys the remote
 * binds, with Watch TV. Each word is the drawing's word for the key at the scan the family's own table gives that
 * place, `DEVICE_KEYS`: on the Harmony 350's drawing and on the European Harmony 300's, all four and Watch TV.
 *
 * **Control**: the same comparison over the family's words with two scans swapped, and with one word misspelt, finds
 * each; and the device key words with two places swapped are found at the wrong keys.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { capabilitiesOf, chooseByModel, recipe } from '@freeharmony-sdk/config';
import { DEVICE_KEYS } from '@freeharmony-sdk/config/build';

import { H300EU, H350, H600, H650, H700, ONE, keyOf, keyOfScan } from '../src/index.ts';
import type { Model } from '../src/types.ts';

/** How a family's words for its keys stand against a model's drawing. */
interface Comparison {
  /** Words the drawing gives the key at the word's scan. */
  readonly sameScan: string[];
  /** Words the drawing names on a key it carries no scan for, so only the family states the scan. */
  readonly drawnWithoutScan: string[];
  /** Words no key of the drawing carries. */
  readonly notDrawn: string[];
  /** Words whose scan the drawing gives another key, or that the drawing puts at another scan, each with both. */
  readonly differs: string[];
  /** Keypad keys the drawing gives a scan the family offers no word for. */
  readonly notOffered: string[];
}

function compare(model: Model, words: readonly string[], scanOf: (word: string) => number | undefined): Comparison {
  const out: Comparison = { sameScan: [], drawnWithoutScan: [], notDrawn: [], differs: [], notOffered: [] };
  for (const word of words) {
    const scan = scanOf(word);
    const atScan = scan === undefined ? undefined : keyOfScan(model, scan);
    const byName = keyOf(model, word);
    if (atScan !== undefined) {
      if (atScan.name === word) out.sameScan.push(word);
      else out.differs.push(`${word} at scan ${String(scan)}, where the drawing has ${atScan.name}`);
    } else if (byName === undefined) {
      out.notDrawn.push(word);
    } else if (byName.scan === undefined) {
      out.drawnWithoutScan.push(word);
    } else {
      out.differs.push(`${word} at scan ${String(scan)}, where the drawing has it at ${byName.scan}`);
    }
  }
  const offered = new Set(words.map(scanOf));
  for (const key of model.keys) {
    if (key.kind === 'keypad' && key.scan !== undefined && !offered.has(key.scan)) out.notOffered.push(key.name);
  }
  return out;
}

/** A model's family's words and the scan of each, from the codec's main entry, as an application asks. */
function familyKeys(
  name: string,
  skin: number,
): { readonly words: readonly string[]; readonly scanOf: (word: string) => number | undefined } {

  const { family } = chooseByModel({ name, skin });
  assert.ok(family.kind === 'compiled' && family.recipeKeys !== undefined, `the ${name}'s family builds key choices`);
  const builder = family.recipeKeys;

  return { words: builder.keys, scanOf: (word) => builder.scanOf(word) };

}

/** The Harmony One family's words. */
const oneFamilyKeys = () => familyKeys('Harmony One', 54);

test('the Harmony One family\'s 37 words for its keys are the drawing\'s, each at the drawing\'s own scan, and none other', () => {
  const { words, scanOf } = oneFamilyKeys();
  assert.equal(words.length, 37);
  const found = compare(ONE, words, scanOf);
  assert.equal(found.sameScan.length, 37);
  assert.deepEqual(found.drawnWithoutScan, []);
  assert.deepEqual(found.notDrawn, []);
  assert.deepEqual(found.differs, []);
  // Every keypad key the drawing gives a scan is one the family offers, bar the three seen in runs on the spare
  // remote, Off, Activities and Help, which the family offers no word for: the drawing has 40 such keys.
  assert.deepEqual(found.notOffered, ['Off', 'Activities', 'Help']);
  assert.equal(ONE.keys.filter((key) => key.kind === 'keypad' && key.scan !== undefined).length, 40);
  // The scan the family gives Enter is the drawing's own for the key printed E, seen on the spare in a run.
  assert.equal(scanOf('Enter'), 13);
  assert.equal(keyOfScan(ONE, 13)?.name, 'Enter');
});

test('the Harmony 600, 650 and 700 family\'s 41 words for its keys are each drawing\'s, every one at the drawing\'s own scan, Enter\'s 54 the one code of its column left on the 665, and none other', () => {
  for (const [model, name, skin] of [[H600, 'Harmony 600', 71], [H650, 'Harmony 650', 72], [H700, 'Harmony 700', 66]] as const) {
    const { words, scanOf } = familyKeys(name, skin);
    assert.equal(words.length, 41, name);
    const found = compare(model, words, scanOf);
    assert.equal(found.sameScan.length, 41, name);
    assert.deepEqual(found.drawnWithoutScan, [], name);
    assert.deepEqual(found.notDrawn, [], name);
    assert.deepEqual(found.differs, [], name);
    // All Off, seen in a run, is a keypad key the family offers no word for: what it does is the remote's own.
    assert.deepEqual(found.notOffered, ['AllOff'], name);
    // The drawing's keys with a scan: the 41 keypad keys and All Off, and of the keys the screen speaks for Help,
    // the corners, the centre key and the activity keys, which no map of this family lets a person choose.
    const scanned = model.keys.filter((key) => key.scan !== undefined);
    assert.equal(scanned.length, 52, name);
    assert.deepEqual(
      scanned
        .filter((key) => key.kind !== 'keypad')
        .map((key) => key.name)
        .sort(),
      [
        'Help', 'ListenToMusic', 'MoreActivities', 'ScreenLowerLeft', 'ScreenLowerRight', 'ScreenSelect',
        'ScreenUpperLeft', 'ScreenUpperRight', 'WatchAMovie', 'WatchTV',
      ],
      name,
    );
    // The scan the family gives Enter is the drawing's own for the key printed E.
    assert.equal(scanOf('Enter'), 54, name);
    assert.equal(keyOfScan(model, 54)?.name, 'Enter', name);
  }
});

/** A family's words on one printing, and the scan of each there, from the codec's main entry. */
function printingKeys(
  name: string,
  skin: number,
): { readonly words: readonly string[]; readonly scanOf: (word: string) => number | undefined } {

  const { family } = chooseByModel({ name, skin });
  assert.ok(family.kind === 'compiled' && family.recipeKeys !== undefined, `the ${name}'s family builds key choices`);
  const builder = family.recipeKeys;
  const words = builder.keys.filter((word) => builder.scanOf(word, skin) !== undefined);

  return { words, scanOf: (word) => builder.scanOf(word, skin) };

}

test('the Harmony 300 and 350 family\'s words are each printing\'s drawing\'s: 48 of 49 at the Harmony 350\'s own scans with DVR on a key it carries no scan for, 44 of 46 at the European Harmony 300\'s with its two arrows on keys it carries no scan for', () => {

  const deviceKeys = (model: Model): string[] => model.keys
    .filter((key) => key.kind === 'keypad' && key.scan !== undefined && [1, 4, 5, 6, 7].includes(key.scan))
    .map((key) => key.name);

  const h350 = printingKeys('Harmony 350', 104);
  assert.equal(h350.words.length, 49);
  const on350 = compare(H350, h350.words, h350.scanOf);
  assert.equal(on350.sameScan.length, 48);
  assert.deepEqual(on350.drawnWithoutScan, ['Dvr']);
  assert.deepEqual(on350.notDrawn, []);
  assert.deepEqual(on350.differs, []);
  assert.deepEqual([...on350.notOffered].sort(), deviceKeys(H350).sort());
  assert.equal(on350.notOffered.length, 5);
  assert.equal(h350.scanOf('Dvr'), 16);
  assert.equal(keyOfScan(H350, 16), undefined);

  const h300 = printingKeys('Harmony 300', 79);
  assert.equal(h300.words.length, 46);
  const on300 = compare(H300EU, h300.words, h300.scanOf);
  assert.equal(on300.sameScan.length, 44);
  assert.deepEqual(on300.drawnWithoutScan, ['UpArrow', 'DownArrow']);
  assert.deepEqual([h300.scanOf('UpArrow'), h300.scanOf('DownArrow')], [25, 26]);
  assert.deepEqual(on300.notDrawn, []);
  assert.deepEqual(on300.differs, []);
  assert.deepEqual([...on300.notOffered].sort(), deviceKeys(H300EU).sort());
  assert.equal(on300.notOffered.length, 5);

  // The three keys the printings put on one scan under different words, each turned into its scan by the skin.
  assert.deepEqual([h350.scanOf('Favorite5'), h300.scanOf('Favorite3'), h350.scanOf('Favorite3'), h300.scanOf('Teletext')], [2, 2, 11, 11]);
  assert.deepEqual([h300.scanOf('List'), h300.scanOf('Dvr'), h350.scanOf('Teletext')], [16, undefined, undefined]);

  // The US printing, skin 78, has no word: none of its keys has been pressed.
  const { family } = chooseByModel({ name: 'Harmony 350', skin: 104 });
  assert.ok(family.kind === 'compiled' && family.recipeKeys !== undefined);
  const builder = family.recipeKeys;
  assert.deepEqual(builder.keys.filter((word) => builder.scanOf(word, 78) !== undefined), []);

});

test('control: the comparison finds two words swapped between scans, and a word the drawing does not carry', () => {
  const { words, scanOf } = oneFamilyKeys();
  const swapped = (word: string): number | undefined =>
    (word === 'VolumeUp' ? scanOf('VolumeDown') : word === 'VolumeDown' ? scanOf('VolumeUp') : scanOf(word));
  const found = compare(ONE, words, swapped);
  assert.deepEqual(found.differs, ['VolumeUp at scan 4, where the drawing has VolumeDown', 'VolumeDown at scan 3, where the drawing has VolumeUp']);
  assert.equal(found.sameScan.length, 35);
  // The mute key written as the catalogue's command name, Mute, rather than the key's word, VolumeMute.
  const misspelt = words.map((word) => (word === 'VolumeMute' ? 'Mute' : word));
  const again = compare(ONE, misspelt, (word) => scanOf(word === 'Mute' ? 'VolumeMute' : word));
  assert.deepEqual(again.differs, ['Mute at scan 9, where the drawing has VolumeMute']);
});

/**
 * Where each of a model's device keys, as `capabilitiesOf` names them, stands against the drawing: the word and the
 * drawing's word for the key at the scan of the place, `DEVICE_KEYS`, where they differ.
 */
function deviceKeyMismatches(
  model: Model,
  keys: readonly { readonly place: number; readonly name: string; readonly key?: string }[],
): string[] {

  const out: string[] = [];

  for (const one of keys) {
    const scan = DEVICE_KEYS[one.place]!.scan;
    const drawn = keyOfScan(model, scan)?.name;
    if (one.key !== drawn) out.push(`${String(one.key)} at place ${one.place}, where the drawing has ${String(drawn)}`);
    if (one.name !== DEVICE_KEYS[one.place]!.place) out.push(`${one.name} named for place ${one.place}`);
  }

  return out;

}

test('the Harmony 300 and 350\'s device keys, as capabilitiesOf names them, and Watch TV, as keyNames lists it, are the drawing\'s words at the family\'s scans', () => {

  for (const [model, name, skin] of [[H350, 'Harmony 350', 104], [H300EU, 'Harmony 300', 79]] as const) {
    const keys = capabilitiesOf(skin)?.properties.deviceKeys;
    assert.equal(keys?.length, 4, name);
    assert.deepEqual(deviceKeyMismatches(model, keys!), [], name);

    // The keys the remote binds and a document does not, as keyNames lists them: the four and Watch TV, each a key
    // the drawing carries at the family's scan, Watch TV at 6.
    const document = recipe.create({ name, skin });
    const bound = recipe
      .keyNames(document)
      .filter((one) => !one.built)
      .map((one) => one.key);
    assert.deepEqual(bound, [...keys!.map((one) => one.key), 'WatchTV'], name);
    assert.equal(keyOfScan(model, 6)?.name, 'WatchTV', name);
  }

});

test('control: two device key words swapped between places are found at the wrong keys', () => {

  const keys = capabilitiesOf(104)!.properties.deviceKeys!;
  const swapped = keys.map((one) => {
    const other = one.place === 0 ? keys[1]! : one.place === 1 ? keys[0]! : one;
    return {
      ...one,
      ...(other.key === undefined ? {} : { key: other.key }),
    };
  });

  assert.deepEqual(deviceKeyMismatches(H350, swapped), [
    'CablePc at place 0, where the drawing has TvMedia',
    'TvMedia at place 1, where the drawing has CablePc',
  ]);

});
