/**
 * **A user's own Harmony Touch, adopted by a sync that changes nothing and a read back of each document, and synced
 * through its record**, decisions 47 and 51, against the pretend Touch of `adopt-touch-run.ts`, which keeps what it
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
 * reports and by what it hands up, or nothing is delivered; and a record is judged before anything is opened.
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
import { documentsOf } from '../../src/adoption.ts';
import { syncDocument } from '../../src/write.ts';
import { SERIAL } from '../touch/touch-sync-run.ts';
import { ACCOUNT, ADDRESSES } from './sync-attached-touch-run.ts';
import { FIRST_TAGS, childEnvironment, runChain, runChainsCommitted, type StepRun } from './adopt-touch-run.ts';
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
  assert.equal(adopt!.error?.name, 'RailError');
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

test('a remote changed since the record is refused with nothing delivered: by a tag it reports, and by what it hands up before the sync starts', () => {
  const [adopt, retagged] = chains[6]!;
  assert.deepEqual([retagged!.sync?.result, retagged!.sync?.remote], ['refused', 'as-before']);
  assert.match(retagged!.sync?.message ?? '', /ActivityList under another tag than the adoption record says/);
  // The rest of the sync answered unchanged: nothing of the set reached the remote, and it holds what it held.
  assert.deepEqual(statusesOfTheSix(retagged!), SIX.map(() => '304'));
  assert.deepEqual({ ...retagged!.tags, ActivityList: FIRST_TAGS['ActivityList'] }, FIRST_TAGS);
  assert.deepEqual(retagged!.record, adopt!.record);

  const [, handedUp] = chains[7]!;
  assert.deepEqual([handedUp!.sync?.result, handedUp!.sync?.remote], ['refused', 'as-before']);
  assert.match(handedUp!.sync?.message ?? '', /handed up Settings/);
  // Stopped after the hand over and before the sync request.
  assert.ok(acted(handedUp!));
  assert.ok(!handedUp!.written.some((line) => line.endsWith('vnd.logitech.sync')));
  assert.deepEqual(statusesOfTheSix(handedUp!), ['200']);
  // Its own change committed under a tag of ours, so the record kept no longer matches the remote, and both refusals
  // say the remote is adopted again rather than leaving the application to retry through a record that cannot pass.
  assert.deepEqual(handedUp!.record, chains[7]![0]!.record);
  for (const refused of [retagged!, handedUp!]) {
    assert.match(refused.sync?.message ?? '', /it is adopted again before a sync through a record/);
  }
  // The control is the first sync of the first chain, which nothing changed before.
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
