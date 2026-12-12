/**
 * **A user's own Harmony Touch, adopted by a sync that changes nothing and a read back of each document, and synced
 * through its record**, against the pretend Touch of `adopt-touch-run.ts`, which keeps what it
 * holds from one step to the next, its store and queue the test kit's pretend engine.
 *
 * What is held here, each with its control: an adoption answers every document the remote asks for 304 against its own
 * tag and writes its hand over back unchanged under a tag of ours, then reads back each document it did not have in
 * hand, so the record is the six documents by address and tag, each with its body, and the remote holds the tags it
 * held; a read back that stops after its put leaves a record saying which document is still queued, which a sync
 * refuses and a take up completes; an adoption refuses a remote that is not a Touch, a build nobody read
 * and a serial that tells no unit apart, before anything acts, and nothing without the request switches; a sync
 * through the record delivers the set and returns a record of what the remote now holds, which the next sync goes
 * through; the remote has to be the record's unit, by its serial, and still hold what the record says, by the tags it
 * reports and by what it hands up, or the sync stops with nothing delivered, unless it is asked to write it all the
 * same, when the set is delivered with no backup taken; and a record is judged before anything is opened.
 *
 * **And the favourites documents**, against a pretend Touch that holds the user's, the tuning device's and a line up and
 * asks for each with no tag in every sync down, as the bench unit's syncs ask: the adoption answers each 304 and reads
 * each back after the six, under a tag made for its read back, so the record holds them beside the six, and a remote
 * that asks for none leaves an empty list; a stop after a favourites put is said and taken up as a document's is, under
 * the tag the record kept; a sync through the record answers them 304, and puts the record's copies back with 200 only
 * when its caller asks, refusing a restore with nothing to put back before anything is opened. **The controls**: the
 * same sync without the restore, and the restore refused where the set's own documents never make the remote ask for a
 * favourites document, which `touchSetWithFavourites` is held to directly.
 *
 * **And the pictures**, listed and not held: an adoption's record lists each picture its sync asked for, by address and
 * the tag it asked with, untagged and tagged, the result and the outcome giving the same list; a take up carries it, a
 * sync through the record carries it unchanged, and a stored record reads it back, refusing one that is not a list of
 * addresses and tags. **The control**: a record without the list reads as not listed.
 *
 * Everything that acts runs in a child with the two request flags and no other switch, refusing `node-hid`. Nothing
 * reaches a remote on the cable: every remote here is a stand in with a made up serial.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';

import { buildFromRecipe, recipe } from '@freeharmony-sdk/config/node';
import { harmonyTouch } from '@freeharmony-sdk/config/build';
import { unitIdentityFromSerial, unitIdentityText } from '@freeharmony-sdk/usb';

import { readAdoptionRecord, type AdoptionRecord } from '../../src/adopt.ts';
import { documentsOf, favouritesOf, type AdoptedDocument } from '../../src/adoption.ts';
import { picturesAskedIn, touchSetOf, touchSetWithFavourites } from '../../src/touchsync.ts';
import { syncDocument } from '../../src/write.ts';
import { SERIAL } from '../touch/touch-sync-run.ts';
import { ACCOUNT, ADDRESSES } from './sync-attached-touch-run.ts';
import {
  ANOTHER_TAG,
  FAVOURITES,
  FAVOURITES_ACCOUNT,
  FIRST_TAGS,
  PICTURE_TAGS,
  childEnvironment,
  favouritesAddresses,
  pictureAddresses,
  runChain,
  runChainsCommitted,
  type StepRun,
} from './adopt-touch-run.ts';
import { TOUCH_FLAGS } from './no-hardware.ts';

/** The configuration documents, in the order a sync asks for them. */
const SIX: readonly string[] = harmonyTouch.CONFIGURATION_DOCUMENTS;

/** The answers a step wrote to the six configuration documents, by status. */
function statusesOfTheSix(run: StepRun): string[] {
  return run.answers.filter((a) => a.uri.startsWith('harmony://')).map((a) => a.statusCode);
}

/** Whether a step sent anything that acts: the hand over is the first request that does. */
function acted(run: StepRun): boolean {
  return run.written.some((line) => line.endsWith('syncRemoteChanges'));
}

/** Every chain that acts, run once in one child. */
const chains = runChainsCommitted([
  // 0: adopted, then synced through the record twice, the second time with another document.
  [{ action: 'adopt' }, { action: 'sync' }, { action: 'sync', document: 'switched-off' }],
  // 1: adopted with the Settings changed on the remote's screens.
  [{ action: 'adopt', handsUp: 'Settings' }],
  // 2 to 4: adoptions refused, a Harmony One's skin, a build nobody read, a serial of filler.
  [{ action: 'adopt', skin: '0x36' }],
  [{ action: 'adopt', firmware: '4.15.329' }],
  [{ action: 'adopt', serial: '000000000000000000000' }],
  // 5: another Touch on the cable.
  [{ action: 'adopt' }, { action: 'sync', serial: '20000101000000-434343' }],
  // 6 and 7: the remote changed since the record, by another computer and on its own screens.
  [{ action: 'adopt' }, { action: 'sync', retagged: 'ActivityList' }],
  [{ action: 'adopt' }, { action: 'sync', handsUp: 'Settings' }],
  // 8: records refused before anything is opened, and a dry run through the record.
  // (chain 9 below: a read back that stops after its put, a sync refused, the take up, and a sync after it.)
  [
    { action: 'adopt' },
    { action: 'sync', record: 'firmware-not-read' },
    { action: 'sync', record: 'damaged' },
    { action: 'sync', record: 'without-settings' },
    { action: 'sync', keeper: 'adopted' },
    { action: 'sync', commit: false },
  ],
  // 9: the read back of DeviceList stops after its put; a sync through that record; the take up; a sync after it.
  [{ action: 'adopt', readBackStops: 'DeviceList' }, { action: 'sync' }, { action: 'take-up' }, { action: 'sync' }],
  // 10: a take up of a record a sync has written through since.
  [{ action: 'adopt' }, { action: 'sync' }, { action: 'take-up' }],
  // 11: a sync through the record with no account given, and 12: the same through a record holding no bodies.
  [{ action: 'adopt' }, { action: 'sync', accountFromRecord: true }],
  [{ action: 'adopt' }, { action: 'sync', accountFromRecord: true, record: 'without-bodies' }],
  // 13: a remote holding favourites adopted, synced through the record, then synced with its favourites put back.
  [
    { action: 'adopt', favourites: true },
    { action: 'sync', accountFromRecord: true },
    { action: 'sync', accountFromRecord: true, restoreFavourites: true },
  ],
  // 14: the read back of the user's favourites stops after its put; a sync through that record; the take up; a sync
  // putting them back after it.
  [
    { action: 'adopt', favourites: true, readBackStops: 'ContentUser' },
    { action: 'sync', accountFromRecord: true },
    { action: 'take-up' },
    { action: 'sync', accountFromRecord: true, restoreFavourites: true },
  ],
  // 15: a remote that asks for no favourites, adopted, and a sync through its record asked to put them back.
  [{ action: 'adopt' }, { action: 'sync', restoreFavourites: true }],
  // 16: a remote holding its pictures under tags, adopted.
  [{ action: 'adopt', pictureTags: true }],
  // 17: a remote holding favourites and its provider's line up adopted, then synced with two favourite channels stated
  // and with an empty list stated.
  [
    { action: 'adopt', favourites: true },
    { action: 'sync', accountFromRecord: true, document: 'favourites' },
    { action: 'sync', accountFromRecord: true, document: 'no-favourites' },
  ],
  // 18: the same remote synced with a set showing no favourites, whose commit keeps no favourites document, then with
  // two favourite channels stated.
  [
    { action: 'adopt', favourites: true },
    { action: 'sync', accountFromRecord: true, document: 'no-favourites-activity' },
    { action: 'sync', accountFromRecord: true, document: 'favourites' },
  ],
  // 19 and 20: the remote changed since the record as in 6 and 7, and the sync asked to write it all the same.
  [{ action: 'adopt' }, { action: 'sync', retagged: 'ActivityList', writeWhenItDiffers: true }],
  [{ action: 'adopt' }, { action: 'sync', handsUp: 'Settings', writeWhenItDiffers: true }],
  // 21 and 22: the same two changes, the sync asked to force them; 23: the first asked for no backup.
  [{ action: 'adopt' }, { action: 'sync', retagged: 'ActivityList', force: true }],
  [{ action: 'adopt' }, { action: 'sync', handsUp: 'Settings', force: true }],
  [{ action: 'adopt' }, { action: 'sync', retagged: 'ActivityList', noBackup: true }],
]);

/** What a read back asks of the remote, in order: the hash, the provisioning, the queue, the put, the list, the clearing answer and its announcement, and the hash. */
const ONE_READ_BACK = ['confighash', 'provisioning', 'request-list', 'put', 'request-list', 'announcement', 'response', 'confighash'];

/** The reference recipe's documents, which the pretend Touch holds as the bodies of the six. */
const REFERENCE = (() => {
  const built = buildFromRecipe(
    recipe.open(JSON.parse(readFileSync(new URL('../../../config/test/references/touch-test.json', import.meta.url), 'utf8'))),
    { builtAt: '2026-11-14T10:00:00', account: ACCOUNT as never },
  );
  return built.kind === 'documents' ? (built.documents as Readonly<Record<string, unknown>>) : {};
})();

test('a child that adopts a Touch gets the two request flags and no other switch, and refuses the cable', () => {
  const child = childEnvironment();
  assert.deepEqual(child.switches, TOUCH_FLAGS);
  assert.equal(child.loaded, false);
  assert.equal(child.asked, 1);
});

test('a Touch is adopted by a sync that changes nothing and a read back of each document: the record holds the six by address, tag and body, and the remote its tags', () => {
  const [adopt] = chains[0]!;
  assert.equal(adopt!.touch?.ending, 'finished');
  assert.ok(acted(adopt!));
  assert.deepEqual(statusesOfTheSix(adopt!), SIX.map(() => '304'));
  assert.deepEqual(adopt!.answers.filter((a) => a.uri.startsWith('harmony://')).map((a) => a.etag), SIX.map((d) => FIRST_TAGS[d]));
  // The remote holds what it held.
  assert.deepEqual(adopt!.tags, FIRST_TAGS);

  const record = adopt!.record!;
  assert.deepEqual(
    [record.model, record.skin, record.architecture, record.firmware, record.written],
    ['Harmony Touch', 99, 17, '4.15.330', undefined],
  );
  assert.equal(record.unit, unitIdentityText(unitIdentityFromSerial(SERIAL)));
  assert.equal(record.backup.kind, 'documents');
  // Each of the six by its address and tag, and its body as the remote stores it, read back after the sync.
  const documents = documentsOf(record.backup);
  assert.deepEqual(documents.map((d) => d.key).sort(), [...SIX].sort());
  for (const d of documents) {
    assert.deepEqual([d.uri, d.etag, d.resource], [ADDRESSES[d.key], FIRST_TAGS[d.key], REFERENCE[d.key]], d.key);
  }
  assert.deepEqual([adopt!.unread, adopt!.reason, record.readBackQueued], [undefined, undefined, undefined]);
  // One read back a document, in the order a sync asks for them, each put naming its address; nothing left queued.
  assert.deepEqual(adopt!.readBack.puts, SIX.map((d) => ADDRESSES[d]));
  assert.deepEqual(adopt!.readBack.asked, SIX.flatMap(() => ONE_READ_BACK));
  assert.deepEqual(adopt!.queued, []);
  // Stored as JSON and read back, it is itself.
  assert.deepEqual(readAdoptionRecord(JSON.parse(JSON.stringify(record))), record);
});

test('a document changed on the remote\'s screens is handed up, written back under a tag of ours, and its body is in the record', () => {
  const [adopt] = chains[1]!;
  assert.equal(adopt!.touch?.ending, 'finished');
  assert.deepEqual(adopt!.touch?.handedUp, ['Settings']);
  assert.notEqual(adopt!.tags['Settings'], FIRST_TAGS['Settings']);
  const documents = documentsOf(adopt!.record!.backup);
  const settings = documents.find((d) => d.key === 'Settings')!;
  assert.equal(settings.etag, adopt!.tags['Settings']);
  assert.notEqual(settings.resource, undefined);
  // The others were read back, and the one handed up was not: its body crossed the cable in the hand over.
  assert.ok(documents.every((d) => d.resource !== undefined));
  assert.deepEqual(adopt!.readBack.puts, SIX.filter((d) => d !== 'Settings').map((d) => ADDRESSES[d]));
});

test('a read back that stops after its put leaves a record saying which document is queued; a sync through it is refused, and the take up completes it', () => {
  const [adopt, refused, takeUp, after] = chains[9]!;

  // The adoption: the activity list read back, the device list's put queued, the rest not reached.
  assert.equal(adopt!.touch?.ending, 'finished');
  const record = adopt!.record!;
  assert.deepEqual(record.readBackQueued, { key: 'DeviceList', uri: ADDRESSES['DeviceList'] });
  assert.deepEqual(adopt!.unread, SIX.filter((d) => d !== 'ActivityList'));
  assert.match(adopt!.reason ?? '', /read back of DeviceList stopped after its put/);
  assert.deepEqual(adopt!.queued, [ADDRESSES['DeviceList']]);
  assert.deepEqual(documentsOf(record.backup).filter((d) => d.resource !== undefined).map((d) => d.key), ['ActivityList']);
  // Stored as JSON and read back, the queued read back is still said.
  assert.deepEqual(readAdoptionRecord(JSON.parse(JSON.stringify(record))), record);

  // A sync through it is refused before anything is opened, and the put stays queued.
  assert.deepEqual([refused!.sync?.result, refused!.sync?.remote, refused!.opened], ['refused', 'as-before', 0]);
  assert.match(refused!.sync?.message ?? '', /read back of DeviceList stopped after its put.*adoptTouch with takeUp/);
  assert.deepEqual(refused!.queued, [ADDRESSES['DeviceList']]);

  // The take up: no sync, the queued put handed over without a put of its own, then the four not reached.
  assert.equal(takeUp!.touch, undefined);
  assert.equal(acted(takeUp!), false);
  assert.deepEqual(takeUp!.readBack.puts, ['MapList', 'Context', 'Settings', 'ProtocolList'].map((d) => ADDRESSES[d]));
  const resumed = ['confighash', 'provisioning', 'request-list', 'announcement', 'response', 'confighash'];
  assert.deepEqual(takeUp!.readBack.asked, [...resumed, ...[1, 2, 3, 4].flatMap(() => ONE_READ_BACK)]);
  const completed = takeUp!.record!;
  assert.deepEqual([completed.readBackQueued, takeUp!.unread, takeUp!.queued], [undefined, undefined, []]);
  for (const d of documentsOf(completed.backup)) {
    assert.deepEqual([d.etag, d.resource], [FIRST_TAGS[d.key], REFERENCE[d.key]], d.key);
  }
  assert.deepEqual(takeUp!.tags, FIRST_TAGS);

  // The control: a sync through the completed record is not refused.
  assert.equal(after!.sync?.result, 'written');
});

test('a sync through the record with no account given builds with the record\'s, the set the given account builds; a record holding no Context is refused', () => {
  // The account the record's documents state is the one they were built from: the invented account file's context and
  // tuning, the file's own note aside.
  const { about: _, ...built } = ACCOUNT as typeof ACCOUNT & { about?: unknown };
  assert.deepEqual(harmonyTouch.touchAccountOf(REFERENCE as harmonyTouch.SyncDocuments), built);

  const [, fromRecord] = chains[11]!;
  const [, given] = chains[0]!;
  assert.equal(fromRecord!.sync?.result, 'written');
  // Answer for answer, status and tag, what the sync handed the account delivered: the tags are digests of content.
  assert.deepEqual(fromRecord!.answers, given!.answers);

  // The control: a record made before the read back holds no body of Context, and with no account given it is refused
  // before anything is opened.
  const [, withoutBodies] = chains[12]!;
  assert.deepEqual([withoutBodies!.sync?.result, withoutBodies!.sync?.remote, withoutBodies!.opened], ['refused', 'as-before', 0]);
  assert.match(withoutBodies!.sync?.message ?? '', /holds no body of Context/);
});

test('a take up of a record a sync has written through since is refused before anything is opened', () => {
  const [, synced, takeUp] = chains[10]!;
  assert.equal(synced!.sync?.result, 'written');
  assert.deepEqual([takeUp!.error?.name, takeUp!.error?.reason, takeUp!.opened], ['AdoptionError', 'record-damaged', 0]);
  assert.match(takeUp!.error?.message ?? '', /a sync has written through this record since/);
});

test('an adoption refuses before anything acts: a remote that is not a Touch, a build nobody read, a serial that tells no unit apart', () => {
  const refused = [chains[2]![0]!, chains[3]![0]!, chains[4]![0]!];
  assert.deepEqual(refused.map((r) => [r.error?.name, r.error?.reason]), [
    ['AdoptionError', 'model-not-built'],
    ['AdoptionError', 'build-not-read'],
    ['AdoptionError', 'identity-not-readable'],
  ]);
  for (const r of refused) {
    assert.equal(acted(r), false, r.error?.message);
    assert.equal(r.record, undefined);
    assert.deepEqual(r.tags, FIRST_TAGS);
  }
  // The control is the Touch adopted above, which these differ from in one field each.
});

test('without the request switches an adoption is refused before anything is opened', async () => {
  // This process sets no switch, so the rail refuses as it would for an application that set none.
  const [adopt] = await runChain([{ action: 'adopt' }]);
  assert.equal(adopt!.error?.rail, true, 'a RailError, by its class');
  assert.equal(adopt!.opened, 0);
});

test('a sync through the record delivers the set and returns a record of what the remote holds, which the next sync goes through', () => {
  const [adopt, first, second] = chains[0]!;

  assert.deepEqual([first!.sync?.result, first!.sync?.remote], ['written', 'new-configuration']);
  assert.deepEqual(statusesOfTheSix(first!), SIX.map(() => '200'));
  const after = first!.record!;
  // The backup is the adoption's, and what the remote holds now is the set, under the tags it was answered with.
  assert.deepEqual(after.backup, adopt!.record!.backup);
  const written = documentsOf(after.written!);
  assert.deepEqual(Object.fromEntries(written.map((d) => [d.key, d.etag])), first!.tags);
  assert.ok(written.every((d) => d.resource !== undefined));

  // The second, through that record, with another document: what changed is delivered, the rest answered 304 and its
  // body carried over from the record.
  assert.equal(second!.sync?.result, 'written');
  const statuses = statusesOfTheSix(second!);
  assert.ok(statuses.includes('200') && statuses.includes('304'), statuses.join(' '));
  const again = documentsOf(second!.record!.written!);
  assert.deepEqual(Object.fromEntries(again.map((d) => [d.key, d.etag])), second!.tags);
  assert.ok(again.every((d) => d.resource !== undefined));
});

test('another Touch on the cable is refused before anything acts; the record\'s own unit is the control', () => {
  const [adopt, other] = chains[5]!;
  assert.deepEqual([other!.sync?.result, other!.sync?.remote], ['refused', 'as-before']);
  assert.equal(acted(other!), false);
  assert.deepEqual(other!.tags, FIRST_TAGS);
  assert.deepEqual(other!.record, adopt!.record);
  // The control is the first sync of the first chain, the same record and the remote it was taken of.
  assert.equal(chains[0]![1]!.sync?.result, 'written');
});

test('a remote changed since the record stops the sync with nothing delivered: by a tag it reports, and by what it hands up before the sync starts', () => {
  const [adopt, retagged] = chains[6]!;
  assert.deepEqual([retagged!.sync?.result, retagged!.sync?.remote], ['differs', 'as-before']);
  assert.match(retagged!.sync?.message ?? '', /holds something other than its record says/);
  assert.ok(retagged!.lines.some((line) => /ActivityList under another tag than the adoption record says/.test(line)));
  // The rest of the sync answered unchanged: nothing of the set reached the remote, and it holds what it held.
  assert.deepEqual(statusesOfTheSix(retagged!), SIX.map(() => '304'));
  assert.deepEqual({ ...retagged!.tags, ActivityList: FIRST_TAGS['ActivityList'] }, FIRST_TAGS);
  assert.deepEqual(retagged!.record, adopt!.record);

  const [, handedUp] = chains[7]!;
  assert.deepEqual([handedUp!.sync?.result, handedUp!.sync?.remote], ['differs', 'as-before']);
  assert.ok(handedUp!.lines.some((line) => /handed up Settings/.test(line)));
  // Stopped after the hand over and before the sync request.
  assert.ok(acted(handedUp!));
  assert.ok(!handedUp!.written.some((line) => line.endsWith('vnd.logitech.sync')));
  assert.deepEqual(statusesOfTheSix(handedUp!), ['200']);
  // Its own change committed under a tag of ours, so the record kept no longer matches the remote, and both say the
  // two ways on rather than leaving the application to retry through a record that cannot pass.
  assert.deepEqual(handedUp!.record, chains[7]![0]!.record);
  for (const stopped of [retagged!, handedUp!]) {
    assert.ok(stopped.lines.some((line) => /a backup first, by adopting it again, or the same sync asked to write it all the same/.test(line)));
  }
  // The control is the first sync of the first chain, which nothing changed before.
});

test('a remote changed since the record is written all the same where the sync is asked to, with no backup taken', () => {
  // The same two changes as above, the sync asked to write a remote that differs: the set is delivered, and the
  // record it returns keeps the adoption's backup and states what the remote holds now.
  const [adopt, retagged] = chains[19]!;
  const [adoptToo, handedUp] = chains[20]!;
  for (const [adopted, run] of [[adopt!, retagged!], [adoptToo!, handedUp!]] as const) {
    assert.deepEqual([run.sync?.result, run.sync?.remote], ['written', 'new-configuration'], run.sync?.message);
    assert.deepEqual(run.record?.backup, adopted.record?.backup);
    const written = documentsOf(run.record!.written!);
    assert.deepEqual(Object.fromEntries(written.map((d) => [d.key, d.etag])), run.tags);
  }
  // Every one of the six delivered where another computer had left the activities under another tag.
  assert.deepEqual(statusesOfTheSix(retagged!), SIX.map(() => '200'));
  // The change handed up is committed in the hand over and the set answered after it, Settings included.
  assert.ok(acted(handedUp!));
  assert.ok(handedUp!.written.some((line) => line.endsWith('vnd.logitech.sync')));
  assert.equal(statusesOfTheSix(handedUp!).length, SIX.length + 1);
});

test('a record is judged before anything is opened: a build nobody read, a damaged record, one without an address of each document, one in the keeper of a write into flash', () => {
  const [, unread, damaged, withoutSettings, flashKeeper, dryRun] = chains[8]!;
  const refused = [unread!, damaged!, withoutSettings!, flashKeeper!];
  for (const r of refused) {
    assert.deepEqual([r.sync?.result, r.sync?.remote, r.opened], ['refused', 'as-before', 0], r.sync?.message);
  }
  assert.match(unread!.sync?.message ?? '', /4\.15\.329/);
  assert.match(damaged!.sync?.message ?? '', /digest/);
  assert.equal(damaged!.record, undefined);
  assert.match(withoutSettings!.sync?.message ?? '', /no address of Settings/);
  assert.match(flashKeeper!.sync?.message ?? '', /adoption record for a write into flash/);

  // The control, a dry run through the same record: the remote opened for its power source, nothing sent that acts,
  // and the record carried.
  assert.deepEqual([dryRun!.sync?.result, dryRun!.opened, acted(dryRun!)], ['dry-run', 1, false]);
  assert.notEqual(dryRun!.record, undefined);
});

test('a Touch\'s record handed to a write into flash is refused before anything is opened', async () => {
  const touchRecord: AdoptionRecord = chains[0]![0]!.record!;
  let opened = 0;
  const outcome = await syncDocument({
    document: recipe.create({ name: 'Harmony One', skin: 54 }),
    remote: {
      kind: 'attached',
      found: {
        vendorId: 0x046d, productId: 0xc121, path: undefined, product: 'Harmony Remote', manufacturer: 'Logitech', release: 0x1054,
      },
      keeper: {
        kind: 'adopted',
        record: touchRecord,
        keep: () => undefined,
        open: async () => {
          opened += 1;
          throw new Error('never opened');
        },
      },
    },
    sources: { builtAt: '2026-11-14T10:00:00' },
    commit: false,
    onEvent: () => undefined,
    journal: () => undefined,
  });
  assert.deepEqual([outcome.result, outcome.remote, opened], ['refused', 'as-before', 0]);
  assert.match(outcome.message ?? '', /synced by answering it and not written into flash/);
});

/** The favourites documents a record holds, by kind, as `favouritesOf` gives them. */
function favouritesByKind(record: AdoptionRecord): Record<string, AdoptedDocument> {
  return Object.fromEntries((favouritesOf(record) ?? []).map((d) => [d.key, d]));
}

test('a remote holding favourites is adopted with each one its sync asked for read back after the six, by address, a tag of the run and its body', () => {
  const [adopt] = chains[13]!;
  const addresses = favouritesAddresses();
  const kinds = ['user favourites', 'device favourites', 'line up'];

  // The three the remote asks for, in the forms the read back's rail names; the control for the rest of this test.
  assert.deepEqual(Object.keys(addresses), kinds);

  assert.equal(adopt!.touch?.ending, 'finished');
  // The sync asked for each with no tag and answered it 304, so the remote kept its own.
  assert.deepEqual(adopt!.favouritesAnswered.map((a) => [a.uri, a.statusCode, a.resource]), kinds.map((k) => [addresses[k], '304', undefined]));
  assert.deepEqual(adopt!.touch?.favouritesAsked, kinds.map((k) => addresses[k]));

  // The six first, then the three, one read back each.
  assert.deepEqual(adopt!.readBack.puts, [...SIX.map((d) => ADDRESSES[d]), ...kinds.map((k) => addresses[k])]);
  assert.deepEqual(adopt!.readBack.asked, [...SIX, ...kinds].flatMap(() => ONE_READ_BACK));
  assert.deepEqual([adopt!.queued, adopt!.unread, adopt!.reason], [[], undefined, undefined]);
  // A favourites document's put reloads nothing and changes no tag of the six.
  assert.deepEqual(adopt!.tags, FIRST_TAGS);

  const record = adopt!.record!;
  const held = favouritesByKind(record);
  assert.deepEqual(Object.keys(held).sort(), [...kinds].sort());
  for (const kind of kinds) {
    assert.deepEqual([held[kind]!.uri, held[kind]!.resource], [addresses[kind], FAVOURITES[kind]], kind);
    assert.match(held[kind]!.etag ?? '', /^[0-9a-f-]{36}$/, `${kind}: the tag made for its read back`);
  }
  // The six are as an adoption without favourites leaves them.
  for (const d of documentsOf(record.backup)) assert.deepEqual([d.etag, d.resource !== undefined], [FIRST_TAGS[d.key], true], d.key);
  // Stored as JSON and read back, it is itself; with its favourites' digest damaged, or a queued read back naming a
  // favourites document it does not hold, it is refused.
  assert.deepEqual(readAdoptionRecord(JSON.parse(JSON.stringify(record))), record);
  const damaged = { ...record, favourites: { ...record.favourites!, sha256: '0'.repeat(64) } };
  assert.throws(() => readAdoptionRecord(JSON.parse(JSON.stringify(damaged))), (error) => (error as { reason?: string }).reason === 'record-damaged');
  const strange = { ...record, readBackQueued: { key: 'user favourites', uri: `${harmonyTouch.CONTENT_USER}elsewhere` } };
  assert.throws(() => readAdoptionRecord(JSON.parse(JSON.stringify(strange))), /queued read back of a document the record does not hold/);
});

test('a sync through the record keeps the remote\'s favourites with 304; asked to put them back, it answers each 200 with the record\'s copy', () => {
  const [adopt, kept, restored] = chains[13]!;
  const addresses = favouritesAddresses();
  const kinds = Object.keys(addresses);

  assert.equal(kept!.sync?.result, 'written');
  assert.deepEqual(kept!.favouritesAnswered.map((a) => [a.uri, a.statusCode]), kinds.map((k) => [addresses[k], '304']));

  assert.equal(restored!.sync?.result, 'written', restored!.sync?.message);
  assert.deepEqual(restored!.favouritesAnswered.map((a) => [a.uri, a.statusCode]), kinds.map((k) => [addresses[k], '200']));
  const held = favouritesByKind(adopt!.record!);
  for (const a of restored!.favouritesAnswered) {
    const kind = kinds.find((k) => addresses[k] === a.uri)!;
    assert.deepEqual(a.resource, held[kind]!.resource, kind);
  }
  // The six were answered as without the restore: the same build, against the tags the first sync left.
  assert.deepEqual(statusesOfTheSix(restored!), SIX.map(() => '304'));
  // The record keeps its favourites through both syncs, never changed by one.
  assert.deepEqual([kept!.record!.favourites, restored!.record!.favourites], [adopt!.record!.favourites, adopt!.record!.favourites]);
});

test('a favourites read back that stops after its put leaves the record saying so; a sync is refused, the take up completes it under the tag it kept', () => {
  const [adopt, refused, takeUp, after] = chains[14]!;
  const addresses = favouritesAddresses();
  const user = addresses['user favourites']!;

  const record = adopt!.record!;
  assert.deepEqual(record.readBackQueued, { key: 'user favourites', uri: user });
  assert.deepEqual(adopt!.unread, ['user favourites', 'device favourites', 'line up']);
  assert.match(adopt!.reason ?? '', /read back of user favourites stopped after its put/);
  assert.deepEqual(adopt!.queued, [user]);
  // The six were read before it, and the tag its put carried is in the record.
  assert.ok(documentsOf(record.backup).every((d) => d.resource !== undefined));
  assert.match(favouritesByKind(record)['user favourites']!.etag ?? '', /^[0-9a-f-]{36}$/);
  assert.deepEqual(readAdoptionRecord(JSON.parse(JSON.stringify(record))), record);

  assert.deepEqual([refused!.sync?.result, refused!.opened], ['refused', 0]);
  assert.match(refused!.sync?.message ?? '', /read back of user favourites stopped after its put/);

  // The take up: the queued put handed over without a put of its own, then the other two.
  assert.deepEqual(takeUp!.readBack.puts, [addresses['device favourites'], addresses['line up']]);
  const resumed = ['confighash', 'provisioning', 'request-list', 'announcement', 'response', 'confighash'];
  assert.deepEqual(takeUp!.readBack.asked, [...resumed, ...ONE_READ_BACK, ...ONE_READ_BACK]);
  const completed = takeUp!.record!;
  assert.deepEqual([completed.readBackQueued, takeUp!.unread, takeUp!.queued], [undefined, undefined, []]);
  for (const [kind, d] of Object.entries(favouritesByKind(completed))) assert.deepEqual(d.resource, FAVOURITES[kind], kind);
  assert.equal(favouritesByKind(completed)['user favourites']!.etag, favouritesByKind(record)['user favourites']!.etag);

  // The control: a sync through the completed record goes through, and puts them back when asked.
  assert.equal(after!.sync?.result, 'written', after!.sync?.message);
  assert.deepEqual(after!.favouritesAnswered.map((a) => a.statusCode), ['200', '200', '200']);
});

test('a remote that asks for no favourites is adopted with an empty list, and a sync asked to put them back is refused before anything is opened', () => {
  const [adopt, restore] = chains[15]!;
  assert.deepEqual(favouritesOf(adopt!.record!), []);
  assert.deepEqual([restore!.sync?.result, restore!.sync?.remote, restore!.opened], ['refused', 'as-before', 0]);
  assert.match(restore!.sync?.message ?? '', /asked for no favourites document when it was adopted/);
  // The control is the same sync without the restore, the first chain's, which goes through.
  assert.equal(chains[0]![1]!.sync?.result, 'written');
});

test('the restore is refused for a record holding no favourites, no body of one, one the set answers, and one the set never makes the remote ask for', () => {
  const addresses = favouritesAddresses();
  const built = buildFromRecipe(
    recipe.open(JSON.parse(readFileSync(new URL('../../../config/test/references/touch-test.json', import.meta.url), 'utf8'))),
    { builtAt: '2026-11-14T10:00:00', account: FAVOURITES_ACCOUNT as never },
  );
  assert.equal(built.kind, 'documents');
  const made = touchSetOf(built as Extract<typeof built, { kind: 'documents' }>, ADDRESSES);
  assert.ok('set' in made);
  const set = made.set;
  const three: AdoptedDocument[] = Object.entries(addresses).map(([key, uri]) => ({ key, uri, etag: 'run-tag', resource: FAVOURITES[key] }));

  // The control: the three, each at an address the set's documents make the remote ask for, pass.
  const restored = touchSetWithFavourites(set, three);
  assert.ok('set' in restored, 'refusals' in restored ? restored.refusals.join('; ') : '');
  assert.equal(restored.set.answers.length, set.answers.length + 3);

  const refusals = (favourites: readonly AdoptedDocument[] | undefined, into = set): string => {
    const r = touchSetWithFavourites(into, favourites);
    return 'refusals' in r ? r.refusals.join('; ') : 'passed';
  };
  assert.match(refusals(undefined), /holds no favourites documents/);
  assert.match(refusals([]), /asked for no favourites document/);
  assert.match(refusals([{ key: 'line up', uri: addresses['line up']! }]), /no body of a provider's line up/);
  assert.match(refusals(three, restored.set), /already answers the user's favourites/);
  // A user's favourites at another household's address: the set's Context never makes the remote ask there.
  const elsewhere = { ...three[0]!, uri: `${harmonyTouch.CONTENT_USER}example.invalid/someone-else/household` };
  assert.match(refusals([elsewhere]), /ContentUser sits at an address the set's own documents never make the remote ask for/);
});

test('an adoption lists each picture its sync asked for by address and tag, holding none, and a sync through the record carries the list', () => {

  const addresses = pictureAddresses();
  const untagged = addresses.map((uri) => ({ uri }));
  const [adopt, first, second] = chains[0]!;

  // Asked for with no tag: listed by address alone, in the order asked, the outcome, the record and the result agreeing.
  assert.deepEqual(adopt!.touch?.picturesAsked, untagged);
  assert.deepEqual(adopt!.record!.pictures, untagged);
  assert.deepEqual(adopt!.pictures, untagged);

  // Two syncs through the record later, each delivering a set, the list is still the adoption's.
  assert.deepEqual([first!.record!.pictures, second!.record!.pictures], [untagged, untagged]);

  // Asked for under tags: each listed with the tag it was asked with, and answered 304 against it.
  const [tagged] = chains[16]!;
  const withTags = addresses.map((uri, i) => ({ uri, etag: PICTURE_TAGS[i] }));

  assert.deepEqual(tagged!.record!.pictures, withTags);
  assert.deepEqual(tagged!.pictures, withTags);

  const answered = tagged!.answers
    .filter((a) => addresses.includes(a.uri))
    .map((a) => [a.statusCode, a.etag]);

  assert.deepEqual(answered, withTags.map((p) => ['304', p.etag]));

  // A take up carries the list of the record it completes.
  const [stopped, , takeUp] = chains[9]!;

  assert.deepEqual([stopped!.record!.pictures, takeUp!.pictures], [untagged, untagged]);

  // Stored as JSON and read back, the list is itself; a list that is not addresses and tags is refused.
  const record = tagged!.record!;

  assert.deepEqual(readAdoptionRecord(JSON.parse(JSON.stringify(record))).pictures, withTags);

  for (const pictures of ['a list', [{ uri: 1 }], [{ uri: addresses[0], etag: 2 }], [null]]) {
    assert.throws(
      () => readAdoptionRecord({ ...record, pictures }),
      (error) => error instanceof Error && /lists pictures that are not each an address and a tag/.test(error.message),
    );
  }

  // The control: a record without the list reads as not listed, and an empty list as none asked for.
  const { pictures: _, ...unlisted } = record;

  assert.equal('pictures' in readAdoptionRecord(JSON.parse(JSON.stringify(unlisted))), false);
  assert.deepEqual(readAdoptionRecord({ ...record, pictures: [] }).pictures, []);

});

test('the pictures a request list asks for: each get at a picture address once, with the tag it carried, and nothing else', () => {

  const [picture, twin] = pictureAddresses();

  const requests = [
    { verb: 'GET', uri: ADDRESSES['Settings']!, etag: 'a-document' },
    { verb: 'GET', uri: picture!, etag: 'first' },
    { verb: 'GET', uri: picture!, etag: 'second' },
    { verb: 'GET', uri: twin!, etag: '' },
    { verb: 'PUT', uri: 'content-image://made-up/put', resource: '' },
    { verb: 'GET', uri: 'https://example.invalid/logo.png' },
    { verb: 'GET', uri: harmonyTouch.CONTENT_USER },
  ];

  // The first asking of an address is kept, an empty tag is none, and a put or a document is not a picture asked for.
  assert.deepEqual(picturesAskedIn(requests), [
    { uri: picture, etag: 'first' },
    { uri: twin },
    { uri: 'https://example.invalid/logo.png' },
  ]);
  assert.deepEqual(picturesAskedIn([]), []);

});

/** The stations of the user's favourites document an answer carries, by service, and the dial numbers of the device's. */
function filedUnder(run: StepRun): { readonly user: Record<string, number>; readonly device: Record<string, string[]> } {

  const addresses = favouritesAddresses();
  const answered = (kind: string) => run.favouritesAnswered.find((a) => a.uri === addresses[kind] && a.statusCode === '200')?.resource;
  const user = answered('user favourites') as { preferences: Record<string, Record<string, { stations: unknown[] }>> };
  const device = answered('device favourites') as { services: Record<string, { dialPositions: { number: string }[] }> };

  return {
    user: Object.fromEntries(Object.entries(Object.values(user.preferences)[0]!).map(([service, one]) => [service, one.stations.length])),
    device: Object.fromEntries(Object.entries(device.services).map(([service, one]) => [service, one.dialPositions.map((d) => d.number)])),
  };

}

test('favourite channels stated for a remote holding its provider\'s line up are filed under that service, the line up answered 304 so the remote keeps it; an empty list the same, holding none', () => {
  const [, stated, empty] = chains[17]!;
  const addresses = favouritesAddresses();
  const kinds = ['user favourites', 'device favourites', 'line up'];

  assert.equal(stated!.sync?.result, 'written', stated!.sync?.message);
  assert.deepEqual(stated!.favouritesAnswered.map((a) => [a.uri, a.statusCode]), kinds.map((k) => [addresses[k], k === 'line up' ? '304' : '200']));
  assert.deepEqual(filedUnder(stated!), { user: { 'lineup-1': 2 }, device: { 'lineup-1': ['7', '123'] } });

  // Stated as an empty list: the two documents holding none, delivered, and the line up still the remote's.
  assert.equal(empty!.sync?.result, 'written', empty!.sync?.message);
  assert.deepEqual(empty!.favouritesAnswered.map((a) => [a.uri, a.statusCode]), kinds.map((k) => [addresses[k], k === 'line up' ? '304' : '200']));
  assert.deepEqual(filedUnder(empty!), { user: { 'lineup-1': 0 }, device: { 'lineup-1': [] } });
});

test('after a set showing no favourites, favourite channels stated carry the line up the adoption read back, answered 200, since the remote holds no favourites document then', () => {
  const [adopt, without, stated] = chains[18]!;
  const addresses = favouritesAddresses();

  // The set with no favourites activity builds, its favourites requests answered 304, as before.
  assert.equal(without!.sync?.result, 'written', without!.sync?.message);
  assert.ok(without!.favouritesAnswered.every((a) => a.statusCode === '304'));

  // Its commit keeps no favourites document, so the next set brings all three: ours two, and the record's line up.
  assert.equal(stated!.sync?.result, 'written', stated!.sync?.message);
  assert.deepEqual(stated!.favouritesAnswered.map((a) => [a.uri, a.statusCode]), [
    [addresses['user favourites'], '200'],
    [addresses['device favourites'], '200'],
    [addresses['line up'], '200'],
  ]);
  const lineUp = favouritesByKind(adopt!.record!)['line up']!;
  assert.deepEqual(stated!.favouritesAnswered.find((a) => a.uri === addresses['line up'])!.resource, lineUp.resource);
  assert.deepEqual(filedUnder(stated!), { user: { 'lineup-1': 2 }, device: { 'lineup-1': ['7', '123'] } });
});

test('a remote changed since the record is forced: the set delivered, and what the remote held then the record\'s backup', () => {
  const [adopt, retagged] = chains[21]!;
  const [adoptToo, handedUp] = chains[22]!;
  for (const [adopted, run] of [[adopt!, retagged!], [adoptToo!, handedUp!]] as const) {
    assert.deepEqual([run.sync?.result, run.sync?.remote], ['written', 'new-configuration'], run.sync?.message);
    assert.notDeepEqual(run.record?.backup, adopted.record?.backup);
    assert.ok(run.lines.some((line) => /what it held is the record's backup from here on/.test(line)));
  }
  // Another computer's tag is the backup's for that document, with no body, since no read hands one back; the others
  // keep the adoption's tag and body.
  const backup = new Map(documentsOf(retagged!.record!.backup).map((d) => [d.key, d]));
  assert.equal(backup.get('ActivityList')?.etag, ANOTHER_TAG);
  assert.equal(backup.get('ActivityList')?.resource, undefined);
  for (const before of documentsOf(adopt!.record!.backup).filter((d) => d.key !== 'ActivityList')) {
    assert.deepEqual(backup.get(before.key), before);
  }
  // What the remote handed up is the backup's, under the tag it was committed with and with its body.
  const handed = documentsOf(handedUp!.record!.backup).find((d) => d.key === 'Settings')!;
  const adoptedSettings = documentsOf(adoptToo!.record!.backup).find((d) => d.key === 'Settings')!;
  assert.notEqual(handed.etag, adoptedSettings.etag);
  assert.notEqual(handed.resource, undefined);
});

test('a remote changed since the record and synced with no backup still stops: the answered sync reads no backup to skip', () => {
  const [adopt, bare] = chains[23]!;
  assert.deepEqual([bare!.sync?.result, bare!.sync?.remote], ['differs', 'as-before']);
  assert.deepEqual(bare!.record, adopt!.record);
});
