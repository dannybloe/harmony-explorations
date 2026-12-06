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
 * * a document stating none built byte for byte as before, and an account with no household profile refused;
 * * **an empty list told from none**: the device's favourites stated as an empty list build the user's and the device's
 *   documents holding none and our empty line up, which the reader reads as no favourite at addresses the remote asks
 *   for, where a document stating no list for the device builds no favourites document at all; the screens handle an
 *   empty list as no favourite with an offer to add one, `favourites-and-settings.md` "The documents";
 * * **the provider's line up kept**: with an account stating the line up the remote holds, `lineUpService`, the
 *   channels are filed under that service and no line up is built, so a sync answers the remote's own 304; the account
 *   a remote's documents state names that service where they hold its line up, and none where they hold no line up or
 *   one of ours;
 * * **two favourites that send the same digits** a note of the check naming both and never a refusal: 7 and 07 on the
 *   LG TV, whose tuning pads to three digits, both send 0 0 7; with the padding stated as none they send 7 and 0 7, and
 *   the check says nothing.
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
import { CONTENT_DEVICE, CONTENT_SERVICE, CONTENT_USER, type SyncDocuments } from '../../../src/families/harmony-touch/documents.ts';
import { TIMING, TouchEngine } from '../../../src/families/harmony-touch/engine.ts';
import { FAVOURITES_LIMIT, OUR_FAVOURITES_SERVICE } from '../../../src/families/harmony-touch/favourites.ts';
import { readConfiguration } from '../../../src/families/harmony-touch/read.ts';
import { touchAccountOf } from '../../../src/families/harmony-touch/fromnothing.ts';
import { touchDigitsSent } from '../../../src/families/harmony-touch/recipemaps.ts';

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
  // 7 and 07 both send 0 0 7 on the LG TV, a note and no refusal, `touchDigitsSent`.
  assert.deepEqual(recipe.check(document).map((one) => one.severity), ['note']);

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

  // Removed whole, the document states an empty list, and the remote is given documents holding none.
  const removed = recipe.setFavourites(fewer, lg, []).document;
  assert.deepEqual(removed.favourites, [{ device: 'LG TV', channels: [] }]);
  assert.deepEqual(numbers(removed), []);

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
    'no activity shows the favourite channels of KPN: an activity shows the favourite channels of the device that has its channel changing role, once the activity is marked to show them',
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

test('an empty list stated for the device builds the user\'s and the device\'s documents holding none and our empty line up, which the reader reads as no favourite; no list stated builds none of them', () => {
  const document = reference();
  const lg = idOf(document, 'LG TV');
  const empty = recipe.setFavourites(document, lg, []).document;
  assert.deepEqual(recipe.check(empty), []);

  const documents = documentsOf(empty);
  const kept = Object.keys(documents).filter((key) => key.startsWith('content://'));
  assert.equal(kept.length, 3);
  const [shown] = readConfiguration(documents).favourites;
  assert.ok(shown !== undefined);
  assert.equal(shown.serviceId, OUR_FAVOURITES_SERVICE);
  assert.deepEqual([shown.missing, shown.favourites], [[], []]);
  assert.deepEqual(Object.values(Object.values(shown.user!.preferences!)[0]!)[0], { stations: [] });
  assert.deepEqual(shown.deviceDocument?.services?.[OUR_FAVOURITES_SERVICE], { dialPositions: [] });
  assert.deepEqual(favouritesAddressFindings(documents), []);
  assert.deepEqual(refusalsBeforeASync(documents), []);

  // The control: the reference states no list for the LG TV, and builds no favourites document, the remote keeping its
  // own; the six are the same either way.
  const plain = documentsOf(document);
  assert.deepEqual(Object.keys(plain).filter((key) => key.startsWith('content://')), []);
  for (const key of Object.keys(plain)) assert.equal(JSON.stringify(documents[key as keyof SyncDocuments]), JSON.stringify(plain[key as keyof SyncDocuments]), key);
});

/** The invented account with the line up the remote holds named: a provider's service of nobody's. */
const WITH_LINE_UP = { ...ACCOUNT as object, lineUpService: 'lineup-of-nobody' } as never;

test('with the line up the remote holds named in the account, the channels are filed under the provider\'s service and no line up is built, so the remote is asked for its own', () => {
  const documents = documentsOf(withThree(), WITH_LINE_UP);
  const favourites = Object.keys(documents).filter((key) => key.startsWith('content://'));
  assert.deepEqual(favourites.map((key) => key.slice(0, key.indexOf(';'))), [CONTENT_USER.slice(0, -1), CONTENT_DEVICE.slice(0, -1)]);

  // The line up of that service is what the user's document makes the remote ask for, and the set leaves it to the
  // remote: missing from the set, answered 304 by a sync, so the remote keeps the one it holds.
  const [shown] = readConfiguration(documents).favourites;
  assert.ok(shown !== undefined);
  assert.equal(shown.serviceId, 'lineup-of-nobody');
  assert.deepEqual(shown.missing, [`${CONTENT_SERVICE}lineup-of-nobody`]);
  assert.deepEqual(shown.favourites.map((one) => [one.number, one.added]), [['7', true], ['123', true], ['07', true]]);
  assert.deepEqual(favouritesAddressFindings(documents), []);
  assert.deepEqual(refusalsBeforeASync(documents), []);

  // An empty list under the same service: two documents holding none, the line up the remote's.
  const empty = documentsOf(recipe.setFavourites(reference(), idOf(reference(), 'LG TV'), []).document, WITH_LINE_UP);
  assert.equal(Object.keys(empty).filter((key) => key.startsWith('content://')).length, 2);
  assert.deepEqual(readConfiguration(empty).favourites[0]?.favourites, []);
});

test('the account a remote\'s documents state names the provider\'s line up where they hold it, and none where they hold no line up or one of ours', () => {
  const ours = documentsOf(withThree());
  const service = (documents: Record<string, unknown>) => touchAccountOf(documents as SyncDocuments).lineUpService;

  // Ours: our own service and line up, which a build makes again, so no provider's.
  assert.equal(service(ours), undefined);

  // The provider's line up held beside the user's document naming it: the remote holds it.
  const theirs = documentsOf(withThree(), WITH_LINE_UP);
  assert.equal(service({ ...theirs, [`${CONTENT_SERVICE}lineup-of-nobody`]: { channels: [] } }), 'lineup-of-nobody');
  // The control: the same without the line up, which the documents then do not show the remote holding.
  assert.equal(service(theirs), undefined);
});

test('two favourites that send the same digits are a note naming both and never a refusal, and the same channels on a tuning that pads to one digit are said nothing of', () => {
  const document = withThree();
  const words = 'the favourite channels 7 and 07 of LG TV both send 0 0 7, so the remote shows two favourites that tune the same channel';
  const lg = idOf(document, 'LG TV');
  assert.deepEqual(
    recipe.check(document).map((one) => [one.severity, one.code, one.place, one.message]),
    [['note', 'unfinished', { kind: 'favourite', device: lg, favourite: 2 }, words]],
  );
  // The build goes on: both are delivered, two stations to the remote.
  assert.equal(readConfiguration(documentsOf(document)).favourites[0]?.favourites.length, 3);
  assert.deepEqual([touchDigitsSent('07', 3), touchDigitsSent('7', 3), touchDigitsSent('5.1', 3), touchDigitsSent('07', 0)], ['007', '007', '5.1', '07']);

  // The control: the LG TV's tuning told to pad to one digit, so 7 sends 7 and 07 sends 0 7.
  const unpadded = recipe.setDevice(document, lg, { channelTuning: { fixedDigits: 1 } }).document;
  assert.deepEqual(recipe.check(unpadded), []);
});
