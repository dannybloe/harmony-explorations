/**
 * From what a remote reports, or from a document, to the model a document is made for, through the main entry:
 * `capabilitiesOf` asked by a skin, a name or a document, and the refusal of a name and a skin of two models.
 *
 * **Why this test exists.** An application on the SDK had no single route from a skin to `recipe.create`. A skin
 * gave `capabilitiesOf(59).name`, "Harmony One", and `recipe.create({ name: 'Harmony One', skin: 59 })` then threw
 * `NotBuiltError`, as if the Harmony One waited for work, where the cause was a name and a skin of two printings; a
 * document created by name states no skin, and `capabilitiesOf` took a key or a skin and nothing else. So the route
 * is held here end to end for every release model and its regional printing: the skin to `recipeModel`, that to a
 * document, the document back to the same answer, and the name alone to the same answer.
 *
 * **What is claimed.** For each of the twelve skins of the eight release models, the Harmony One, 300, 350, 600, 650,
 * 665, 700 and Touch, the four with a European printing counted twice: `capabilitiesOf(skin)` names the model's key,
 * the name and skin `recipe.create` takes for that printing, the drawing of its face, and that a document of it
 * builds; `recipe.create` takes that model; and the document and the name each give the same answer back. And the
 * negatives: a skin no model has and the Harmony 300's US printing are answered nothing; a document of a model that
 * is no bench model is answered nothing and one of a bench model outside the release is answered as not building; a
 * name and a skin of two models are refused as `ModelMismatchError` by `capabilitiesOf`, `recipe.create`, a change of
 * the toolkit and `recipeTarget`, naming both models, where before `recipe.create` answered `NotBuiltError`.
 *
 * **The controls**, run once each by a string replacement in the source and reversed the same way: `recipeModel`'s
 * name taken from the bench model rather than the registry fails the twin cases; the document's model not taken off a
 * document fails the document cases; the pair's judgement removed from the toolkit's `servedBy` fails the
 * `recipe.create` case with `NotBuiltError`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  capabilitiesOf,
  ModelMismatchError,
  NotBuiltError,
  recipe,
  RecipeError,
  recipeTarget,
} from '../../src/index.ts';

/** One printing of a release model: the skin it reports, its key, the name `recipe.create` takes and its drawing. */
interface Printing {
  readonly skin: number;
  readonly key: string;
  readonly name: string;
  readonly silhouette: string;
}

const PRINTINGS: readonly Printing[] = [
  { skin: 54, key: 'harmony-one', name: 'Harmony One', silhouette: 'one' },
  { skin: 59, key: 'harmony-one', name: 'Harmony One EMEA', silhouette: 'one' },
  { skin: 79, key: 'harmony-300', name: 'Harmony 300', silhouette: 'h300eu' },
  { skin: 104, key: 'harmony-350', name: 'Harmony 350', silhouette: 'h350' },
  { skin: 71, key: 'harmony-600', name: 'Harmony 600', silhouette: 'h600' },
  { skin: 73, key: 'harmony-600', name: 'Harmony 600 EMEA', silhouette: 'h600' },
  { skin: 72, key: 'harmony-650', name: 'Harmony 650', silhouette: 'h650' },
  { skin: 74, key: 'harmony-650', name: 'Harmony 650 EMEA', silhouette: 'h650' },
  { skin: 75, key: 'harmony-665', name: 'Harmony 665', silhouette: 'h665' },
  { skin: 66, key: 'harmony-700', name: 'Harmony 700', silhouette: 'h700' },
  { skin: 69, key: 'harmony-700', name: 'Harmony 700 EMEA', silhouette: 'h700' },
  { skin: 99, key: 'harmony-touch', name: 'Harmony Touch', silhouette: 'touch' },
];

for (const printing of PRINTINGS) {

  test(`skin ${printing.skin} gives the ${printing.name}, a document is made for it, and the document and the name give it back`, () => {

    const answer = capabilitiesOf(printing.skin);

    assert.ok(answer !== undefined);
    assert.equal(answer.key, printing.key);
    assert.deepEqual(answer.recipeModel, { name: printing.name, skin: printing.skin });
    assert.equal(answer.silhouette, printing.silhouette);
    assert.equal(answer.builds, true);

    // The model the answer names is the one `recipe.create` takes, as it is.
    const document = recipe.create(answer.recipeModel);

    assert.deepEqual(document.model, answer.recipeModel);
    assert.deepEqual(recipe.check(document).filter((problem) => problem.severity === 'error'), []);

    // A document, and the name alone, give the same answer back.
    assert.deepEqual(capabilitiesOf(document), answer);
    assert.deepEqual(capabilitiesOf({ name: printing.name }), answer);
    assert.deepEqual(capabilitiesOf(recipe.create({ name: printing.name })), answer);

  });

}

test('a skin no model has, and the Harmony 300\'s US printing, are answered nothing', () => {

  assert.equal(capabilitiesOf(9999), undefined);
  // Skin 78: the US printing, which nothing builds for, whose statuses were never judged.
  assert.equal(capabilitiesOf(78), undefined);
  assert.equal(capabilitiesOf({ name: 'Harmony 9000' }), undefined);
  // A name no model has beside a skin one has names no remote, so it is not answered as that skin's model.
  assert.equal(capabilitiesOf({ name: 'Harmony 9000', skin: 54 }), undefined);

});

test('a document of a model outside the release: answered nothing for no bench model, as not building for one', () => {

  // The Harmony 880 has a family and so a document, and is no bench model.
  const h880 = recipe.create({ name: 'Harmony 880' });

  assert.equal(capabilitiesOf(h880), undefined);

  // The Harmony 885 is a bench model whose document is started and not built.
  const h885 = capabilitiesOf(recipe.create({ name: 'Harmony 885' }));

  assert.equal(h885?.key, 'harmony-885');
  assert.equal(h885?.builds, false);
  assert.deepEqual(h885?.recipeModel, { name: 'Harmony 885', skin: 17 });

});

test('a name and a skin of two models are their own refusal everywhere the pair is judged, naming both', () => {

  const pair = {
    name: 'Harmony One',
    skin: 59,
  };

  /** The refusal of this pair: a `ModelMismatchError`, a `RecipeError` too, naming both models and the name's skin. */
  const mismatch = (error: unknown): boolean => {

    assert.ok(error instanceof ModelMismatchError, `a ModelMismatchError, not ${String(error)}`);
    assert.ok(error instanceof RecipeError);
    assert.ok(!(error instanceof NotBuiltError));
    assert.equal(error.named, 'Harmony One');
    assert.equal(error.skin, 59);
    assert.equal(error.skinIs, 'Harmony One EMEA');
    assert.deepEqual(error.namedSkins, [54]);
    assert.match(error.message, /skin 59 is the Harmony One EMEA, not the Harmony One, which is skin 54/);
    return true;

  };

  assert.throws(() => recipe.create(pair), mismatch);
  assert.throws(() => capabilitiesOf(pair), mismatch);

  // A document that states the pair, as one written by hand would: refused by a change and by the build's target.
  const stated = {
    ...recipe.create({ name: 'Harmony One' }),
    model: pair,
  };

  assert.throws(() => recipeTarget(stated), mismatch);
  assert.throws(() => capabilitiesOf(stated), mismatch);
  assert.throws(() => recipe.addActivity(stated, { name: 'Watch TV', type: 'WatchTV', devices: [] }), mismatch);

  // Across models too, a model outside the table among them: skin 104 is the Harmony 350, and the Harmony 300 is
  // both its printings, the US one by Logitech's own name for skin 78.
  assert.throws(() => recipe.create({ name: 'Harmony 300', skin: 104 }), (error: unknown) => {
    assert.ok(error instanceof ModelMismatchError);
    assert.match(error.message, /skin 104 is the Harmony 350, not the Harmony 300, whose skins are 78 and 79/);
    return true;
  });

});

test('what is not a pair of two models keeps its own answer: not built, and no remote', () => {

  // A bench model nothing builds for yet is still not built.
  assert.throws(() => recipe.create({ name: 'Harmony 515' }), NotBuiltError);

  // A name that is no Harmony, and a skin no model has, name no remote; neither is a pair of two models.
  const refusedPlainly = (error: unknown): boolean => {
    assert.ok(error instanceof RecipeError);
    assert.ok(!(error instanceof ModelMismatchError));
    return true;
  };

  assert.throws(() => recipe.create({ name: 'Harmony 9000' }), refusedPlainly);
  assert.throws(() => recipe.create({ name: 'Harmony One', skin: 9999 }), refusedPlainly);

});
