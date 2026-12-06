// From what a remote reports to the model a document is made for: a skin, as
// a remote on the cable states it, to its model, a document created for that
// model, and the document back to the same answer. Nothing needs to be
// attached.
import assert from 'node:assert/strict';

import {
  ModelMismatchError,
  recipe,
} from '@freeharmony-sdk/config';
import { remoteModel } from '@freeharmony-sdk/remote/adopt';

// 1. A skin is the number a remote reports for itself. 59 is a Harmony One
// sold in Europe. The answer names the model a document for it is made for,
// as `recipe.create` takes it: Logitech's name for that printing, with "EMEA"
// added, and the skin.
const model = remoteModel(59)!;

assert.equal(model.name, 'Harmony One');
assert.deepEqual(model.recipeModel, {
  name: 'Harmony One EMEA',
  skin: 59,
});

// 2. The same answer says what the SDK does for that remote: a document of it
// builds, the remote is adopted and written through a record, and its face
// has a drawing, by the drawing's id.
assert.equal(model.builds, true);
assert.equal(model.adoption.adopt, true);
assert.equal(model.adoption.write, true);
assert.equal(model.silhouette, 'one');

// 3. A document created for that model, and the document asked again: the
// same answer, so an application holding only the document finds everything
// above from it.
const document = recipe.create(model.recipeModel);

assert.deepEqual(remoteModel(document), model);

// 4. A document created by a model's name alone states no skin; asked about,
// it is answered with the skin its build is chosen by.
const byName = recipe.create({
  name: 'Harmony 350',
});

assert.deepEqual(remoteModel(byName)?.recipeModel, {
  name: 'Harmony 350',
  skin: 104,
});

// 5. A skin of no model the SDK serves is answered nothing.
assert.equal(remoteModel(9999), undefined);

// 6. A name and a skin of two different models are refused as such, naming
// both: skin 59 is the Harmony One EMEA, and the Harmony One is skin 54.
const twoModels = {
  name: 'Harmony One',
  skin: 59,
};

assert.throws(() => recipe.create(twoModels), ModelMismatchError);
