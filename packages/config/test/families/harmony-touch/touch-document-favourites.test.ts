/**
 * **A Harmony Touch's favourite channels stated in the document, built into its three favourites documents**, decision
 * 49: the build writes the favourites of the device the favourites activity changes channels with, decision 46, as the
 * user's document, the tuning device's document and a line up, `favouritesOfDocument`, at the addresses the remote asks
 * for them at.
 *
 * **What the code leans on.** How the remote reads the three, `reference/architectures/harmony-touch/favourites-and-
 * settings.md` "Favourite channels" and "The documents": the order from the user's document, each number and name from
 * the tuning device's dial positions, and a channel added by hand taking all of it from its dial position and asking for
 * no picture. The reader, `readConfiguration`, is the reading of those pages in code, and the engine model,
 * `TouchEngine.favourite`, is what a tap does with a number, held on a unit by the bench's runs of Logitech's
 * favourites, `touch-full-bench-runs.test.ts` in `packages/bench`.
 *
 * **What this file holds**, each on the reference document, `test/references/touch-test.json`, with the toolkit's
 * `setFavourites` stating three channels of the LG TV, which Watch TV changes channels with and is marked to show:
 *
 * * the built documents read back by the reader with the channels in the document's order, each its number and name,
 *   added by hand and with no picture, at addresses the documents themselves make the remote ask for, and passing the
 *   gate;
 * * the engine model tuning a favourite through the LG TV's channel tuning, from no activity and while Watch TV runs;
 * * the toolkit's set, reorder and remove, its limit, and what the check lists: a channel stated twice, refused, and the
 *   favourites of a device no activity shows, a note;
 * * the gate's `favourite twice` refusing two favourites with one number, with the documents of ours as the control;
 * * a document stating none built byte for byte as before, and an account with no household profile refused.
 *
 * **What it does not settle**: what the remote shows and sends with these documents, which a run on a unit says.
 * **Which architectures**: the Harmony Touch alone, firmware 4.15.330; its firmware reports 17 and Logitech's templates
 * file it under 18.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import '../../../src/support/resources.node.ts';
import { buildFromRecipe, builtDigest, recipe, type Recipe } from '../../../src/node.ts';
import { favouritesAddressFindings, refusalsBeforeASync } from '../../../src/families/harmony-touch/check.ts';
import { ComposeRefusal } from '../../../src/families/harmony-touch/compose.ts';
import { CONTENT_DEVICE, type SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { TIMING, TouchEngine } from '../../../src/families/harmony-touch/engine.ts';
import { FAVOURITES_LIMIT, OUR_FAVOURITES_SERVICE } from '../../../src/families/harmony-touch/favourites.ts';
import { readConfiguration } from '../../../src/families/harmony-touch/read.ts';

const FOLDER = fileURLToPath(new URL('../../references/', import.meta.url));
const BUILT_AT = '2026-11-28T09:00:00';
const JOHN_DOE = JSON.parse(readFileSync(join(FOLDER, 'john-doe-account.json'), 'utf8')) as { context: Record<string, unknown> };
/**
 * The invented account of the references with a household address of nobody's put in: the reference account states
 * none, and without one the remote asks for no favourites document at all.
 */
const ACCOUNT = { ...JOHN_DOE, context: { ...JOHN_DOE.context, HouseholdUserProfileUri: 'household-of-nobody' } } as never;

/** The reference document, opened as an application opens it. */
const reference = (): Recipe => recipe.open(JSON.parse(readFileSync(join(FOLDER, 'touch-test.json'), 'utf8')) as Recipe);

/** The id the document gave the device of that name. */
function idOf(document: Recipe, name: string): string {

  const device = document.devices.find((one) => one.name === name);
  assert.ok(device?.id !== undefined, `the document holds ${name}`);

  return device.id;

}

/** The documents a recipe builds for a Harmony Touch, with `account`. */
function documentsOf(document: Recipe, account: never = ACCOUNT): SyncDocuments {

  const built = buildFromRecipe(document, { builtAt: BUILT_AT, account });
  assert.equal(built.kind, 'documents');

  return (built as { documents: SyncDocuments }).documents;

}

/** The reference with three favourite channels of the LG TV: 7 named, 123, and 07, a channel of its own. */
function withThree(): Recipe {

  const document = reference();

  return recipe.setFavourites(document, idOf(document, 'LG TV'), [
    { channel: '7', name: 'News' },
    { channel: '123' },
    { channel: '07' },
  ]).document;

}

test('the favourite channels a document states are built into three documents the reader reads back in order, each added by hand with its number and name and no picture, at addresses the remote asks for', () => {
  const document = withThree();
  assert.deepEqual(recipe.check(document), []);

  const documents = documentsOf(document);
  const [shown, ...others] = readConfiguration(documents).favourites;
  assert.deepEqual(others, []);
  assert.ok(shown !== undefined);
  assert.equal(shown.activity.name, 'Watch TV');
  assert.equal(shown.device?.name, 'LG TV');
  assert.equal(shown.serviceId, OUR_FAVOURITES_SERVICE);
  assert.deepEqual(shown.missing, []);
  assert.deepEqual(
    shown.favourites.map((one) => [one.number, one.name, one.added, one.logo]),
    [['7', 'News', true, undefined], ['123', undefined, true, undefined], ['07', undefined, true, undefined]],
  );

  // Every favourites document the build holds is one the remote asks for, and the set passes the gate.
  assert.equal(Object.keys(documents).filter((key) => key.startsWith('content://')).length, 3);
  assert.deepEqual(favouritesAddressFindings(documents), []);
  assert.deepEqual(refusalsBeforeASync(documents), []);
});

test('a favourite tapped is tuned through the LG TV\'s channel tuning: from no activity Watch TV starts first, and while it runs the number alone goes', () => {
  const engine = new TouchEngine(
    readConfiguration(documentsOf(withThree())),
    TIMING.low,
    (once) => once,
  );
  const sent = (sends: ReturnType<TouchEngine['favourite']>): string[] => sends.map((one) => `${one.device} ${one.command}`);

  // From no activity: Watch TV's start, its two devices on and their inputs, then 7 as the LG TV's tuning sends it,
  // padded to three digits.
  assert.deepEqual(sent(engine.favourite('Watch TV', '7')), [
    'LG TV PowerOn',
    'Denon AV Receiver PowerOn',
    'Denon AV Receiver InputTVAudio',
    'LG TV InputHdmi1',
    'LG TV 0',
    'LG TV 0',
    'LG TV 7',
  ]);

  // While Watch TV runs, the number alone.
  assert.deepEqual(sent(engine.favourite('Watch TV', '123')), ['LG TV 1', 'LG TV 2', 'LG TV 3']);
});

test('the toolkit sets, reorders and removes a Touch\'s favourite channels, refuses more than the remote holds, and the build follows each', () => {
  const document = reference();
  const lg = idOf(document, 'LG TV');
  const numbers = (changed: Recipe): (string | undefined)[] => readConfiguration(documentsOf(changed)).favourites[0]!
    .favourites
    .map((one) => one.number);

  const set = recipe.setFavourites(document, lg, [{ channel: '1' }, { channel: '2' }, { channel: '3' }]).document;
  assert.deepEqual(numbers(set), ['1', '2', '3']);
  const reordered = recipe.setFavourites(set, lg, [{ channel: '3' }, { channel: '1' }, { channel: '2' }]).document;
  assert.deepEqual(numbers(reordered), ['3', '1', '2']);
  const fewer = recipe.setFavourites(reordered, lg, [{ channel: '1' }]).document;
  assert.deepEqual(numbers(fewer), ['1']);

  // Removed whole, the document states none and builds as the reference does.
  const removed = recipe.setFavourites(fewer, lg, []).document;
  assert.equal('favourites' in removed, false);
  assert.equal(JSON.stringify(documentsOf(removed)), JSON.stringify(documentsOf(document)));

  // As many as the remote holds are taken, and one more is refused at the favourite past them.
  const most = Array.from({ length: FAVOURITES_LIMIT + 1 }, (_, k) => ({ channel: String(k + 1) }));
  assert.equal(recipe.setFavourites(document, lg, most.slice(0, FAVOURITES_LIMIT)).document.favourites?.[0]?.channels.length, FAVOURITES_LIMIT);
  assert.throws(() => recipe.setFavourites(document, lg, most), (error: unknown) => error instanceof recipe.ChangeRefused
    && error.reason === 'over-limit'
    && error.message === `a Harmony Touch holds ${FAVOURITES_LIMIT} favourite channels, and ${FAVOURITES_LIMIT + 1} are given`);
});

test('a channel stated twice is listed by the check and refused by the build in the same words, and a device\'s favourites no activity shows are a note the build leaves out', () => {
  const document = reference();
  const twice = recipe.setFavourites(document, idOf(document, 'LG TV'), [{ channel: '7' }, { channel: '7' }]).document;
  const words = 'the favourite channel 7 of LG TV is stated twice, which the remote\'s screens refuse';
  assert.deepEqual(recipe.check(twice).map((one) => [one.severity, one.message]), [['error', words]]);
  assert.throws(() => documentsOf(twice), (error: unknown) => error instanceof ComposeRefusal && error.message === words);

  // The KPN's favourites: Switch Box changes channels with it, but Watch TV is the activity marked to show favourites.
  const kpn = recipe.setFavourites(document, idOf(document, 'KPN'), [{ channel: '5' }]).document;
  assert.deepEqual(recipe.check(kpn).map((one) => [one.severity, one.message]), [[
    'note',
    'no activity shows the favourite channels of KPN: an activity shows those of the device it changes channels with, once it is marked to show them',
  ]]);
  assert.equal(JSON.stringify(documentsOf(kpn)), JSON.stringify(documentsOf(document)));
});

test('the gate refuses two favourites with one channel number, which the remote\'s screens cannot tell apart, and passes the documents of ours they were made from', () => {
  const documents = documentsOf(withThree());
  const device = Object.keys(documents).find((key) => key.startsWith(CONTENT_DEVICE))!;
  const twice = JSON.parse(JSON.stringify(documents)) as Record<string, any>;
  twice[device].services[OUR_FAVOURITES_SERVICE].dialPositions[2].number = '7';

  assert.deepEqual(
    refusalsBeforeASync(twice).map((one) => [one.rule, one.document, one.path]),
    [['favourite twice', 'ContentDevice', 'services.*.dialPositions[2].number']],
  );
  // The control: the documents as built.
  assert.deepEqual(refusalsBeforeASync(documents), []);
});

test('a document stating no favourite channel builds to the reference\'s recorded fingerprint, and one stating some is refused with an account that names no household', () => {
  // The reference states none: built with its own account and moment, it is the build `references.json` records.
  const recorded = (JSON.parse(readFileSync(join(FOLDER, 'references.json'), 'utf8')) as { name: string; builtAt: string; sha256: string }[])
    .find((one) => one.name === 'touch-test')!;
  const plain = buildFromRecipe(reference(), { builtAt: recorded.builtAt, account: JOHN_DOE as never });
  assert.equal(builtDigest(plain), recorded.sha256);
  assert.deepEqual(Object.keys((plain as { documents: SyncDocuments }).documents).filter((key) => key.includes('://')), []);

  // The same account cannot carry favourites: without a household the remote would ask for none of them.
  assert.throws(() => documentsOf(withThree(), JOHN_DOE as never), (error: unknown) => error instanceof ComposeRefusal
    && error.message === 'the account states no household user profile, without which the remote asks for none of the favourite channels');
});
