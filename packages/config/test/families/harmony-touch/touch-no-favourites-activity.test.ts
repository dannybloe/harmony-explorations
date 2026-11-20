/**
 * **A Harmony Touch set in which no activity shows the favourite channels makes the remote ask for no favourites
 * document**, `favouritesAskedFor`, and so keep none at its commit, `keptAtTheCommit`: the case decision 46 leaves a
 * person in when the activity that showed them is switched off or removed, since nothing hands the favourites to
 * another activity.
 *
 * **What the code leans on.** The screens ask for a favourites document per favourites activity, the reader's
 * `favourites`, and a commit keeps only what its sync asked for,
 * `reference/architectures/harmony-touch/favourites-and-settings.md` "Which favourites documents are asked for". The
 * empty set showed it for a set with no activity at all, `touch-empty.test.ts`; this holds it for a set that still has
 * activities, one of which changes channels with the device the favourites belong to.
 *
 * **Measured on a unit.** The test setup with Watch TV switched off through the toolkit was synced to a Harmony Touch:
 * after the six documents the remote asked for two pictures and the finish, and for none of the three favourites
 * documents it asked for in the sync before; off the cable it showed no favourites anywhere, and the activity that
 * changes channels with the same device worked. A put back carrying the three documents was asked for each of them
 * and showed the favourites again. `docs/test-notes/harmony-touch.md`, "No activity showing the favourites".
 *
 * **What this file holds**: the same change made here on the reference document and built; the set with Watch TV
 * asks for the user's and the tuning device's documents, and the set without it for none. **The control** is the
 * first half: the same build with the activity left on asks for two, so the zero is the change's and not the build's.
 * The line up is asked for only once the user's document is among the documents, which a build does not hold.
 *
 * **Which architectures**: the Harmony Touch alone, on firmware 4.15.330.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, recipe, type Recipe } from '../../../src/node.ts';
import type { SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { favouritesAskedFor, keptAtTheCommit } from '../../../src/families/harmony-touch/empty.ts';

const FOLDER = fileURLToPath(new URL('../../references/', import.meta.url));
/**
 * The invented account of the references, with a household address of nobody's put in: the reference account states
 * none, and without one a remote asks for no favourites document whatever its activities, which would make the
 * control below pass for the wrong reason.
 */
const ACCOUNT = ((): never => {
  const account = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as { context: Record<string, unknown> };
  return { ...account, context: { ...account.context, HouseholdUserProfileUri: 'household-of-nobody' } } as never;
})();

/** The documents a recipe builds for a Harmony Touch. */
function documentsOf(document: Recipe): SyncDocuments {

  const built = buildFromRecipe(document, { builtAt: '2026-11-20T09:00:00', account: ACCOUNT });
  assert.equal(built.kind, 'documents');

  return (built as { documents: SyncDocuments }).documents;

}

test('a Touch set whose favourites activity is switched off asks for no favourites document, and the same set with it on asks for two', () => {
  const whole = recipe.open(JSON.parse(readFileSync(join(FOLDER, 'touch-test.json'), 'utf8')) as Recipe);
  const watch = whole.activities.find((one) => one.favourites === true);
  assert.ok(watch !== undefined, 'the reference marks an activity to show the favourites');

  // The control: with the activity on, the user's and the tuning device's documents are asked for.
  assert.equal(favouritesAskedFor(documentsOf(whole)).length, 2);

  const change = recipe.setActivity(whole, watch.id!, { enabled: false });
  assert.deepEqual(
    change.effects.map((one) => one.message),
    [`activity ${watch.name} showed the favourite channels, and while it is switched off no activity shows them`],
  );
  // The check says so as a note and stops nothing: the person may mean it.
  assert.deepEqual(recipe.check(change.document).map((one) => one.severity), ['note']);

  const without = documentsOf(change.document);
  assert.deepEqual(favouritesAskedFor(without), []);
  assert.deepEqual(keptAtTheCommit(without).favourites, []);

  // Another activity still changes channels with the device the favourites belong to, so the zero is not a set with
  // nothing left to tune.
  assert.ok(change.document.activities.some((one) => one.enabled !== false
    && one.devices.some((device) => device.roles?.includes('ChannelChanging'))));
});
