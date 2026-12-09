// A document for one remote: created empty for a model, kept as JSON and
// opened again; and what the SDK can do for a model, asked before a document
// is started.
import assert from 'node:assert/strict';

import {
  buildFromRecipe,
  capabilitiesOf,
  localTimestamp,
  NotBuiltError,
  recipe,
  RecipeError,
} from '@freeharmony-sdk/config';

// The model is named as Logitech names it. A new document holds no device and
// no activity, and is valid as it is.
const one = recipe.create({
  name: 'Harmony One',
});

const touch = recipe.create({
  name: 'Harmony Touch',
});

assert.deepEqual(recipe.devices(one), []);
assert.deepEqual(recipe.check(touch), []);

// The document is plain data. It goes to disk, across a process boundary or
// onto an undo stack as it is, and `open` reads it back, checking its shape
// and giving an id to anything that arrives without one.
const saved = JSON.stringify(one);

assert.deepEqual(recipe.open(JSON.parse(saved)), one);

// A name that is no Harmony is refused, `RecipeError`.
const noHarmony = {
  name: 'Harmony 9000',
};

assert.throws(() => recipe.create(noHarmony), RecipeError);

// How far the SDK serves a model differs per model and per step. A Harmony
// 515's document cannot be started yet: `create` throws `NotBuiltError`, as it
// does for the Harmony Elite and Hub.
const notYet = {
  name: 'Harmony 515',
};

assert.throws(() => recipe.create(notYet), NotBuiltError);

// A Harmony 885's document can be started and changed, and its build is what
// is not built yet. So a model's `create` succeeding does not mean its
// document builds. `NotBuiltError` says what is not built yet.
const later = recipe.create({
  name: 'Harmony 885',
});

let refused: NotBuiltError | undefined;

try {
  buildFromRecipe(later, {
    builtAt: localTimestamp(new Date()),
  });
} catch (error) {
  assert.ok(error instanceof NotBuiltError);
  refused = error;
}

// Its message is a sentence an application may show a person.
assert.match(refused!.message, /is not built yet/);

// So an application asks first, of the document itself or of the model's
// name. `capabilitiesOf` says whether a document of the model builds at all,
// `builds`, which decides whether to offer a build, and it gives the model's
// own properties.
const capabilities = capabilitiesOf(one)!;

assert.equal(capabilities.builds, true);
assert.equal(capabilitiesOf(later)!.builds, false);
assert.equal(capabilities.name, 'Harmony One');
assert.equal(capabilities.properties.maxDevices, 15);

