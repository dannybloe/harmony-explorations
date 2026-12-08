/**
 * A sync of a document to a user's own remote through its adoption record, decision 47, against the pretend remote of
 * the compiled families: no remote is touched by any of this, and every identity is made up.
 *
 * **What is claimed.**
 *
 * * **A committed sync through a record writes the Harmony One, 600, 650 and 700**, through `writeConfiguration` and
 *   its rails as a bench unit's sync does, and ends with the record to keep: the backup as it was, and what the remote
 *   now holds, which the next sync is compared with. The same document again at the same moment through that record
 *   has nothing to write; a later one writes again; the record the first sync was given no longer says what the remote
 *   holds, and a sync through it is refused with nothing sent.
 * * **Each refusal the record adds**, each with a control that passes: another unit on the cable; a remote changed
 *   since the record, in a block of its configuration the write would leave alone as well as in one it erases, while a
 *   change past the configuration that the write leaves alone is not compared; a firmware build whose write
 *   end was not read, stated by the record, refused before anything is opened, or reported by the remote, refused
 *   before anything is sent; a model not built, the Harmony Touch's document to a keeper that holds a record and a
 *   model outside the write's own list; a damaged record, refused before anything is opened; and without the write
 *   flags, refused with the remote as it was.
 * * **Every outcome of a sync through a record carries the record to keep**, the one given wherever the remote was
 *   left as it was.
 * * **The fast path an application's sync takes**, `checks: 'fast'`: the remote's identity read in place of every block
 *   of its configuration, the bytes past the configuration of a block it erases still compared, a remote whose stamp,
 *   checksum or a byte the checksum covers changed since the record stopped with `differs` before anything is erased,
 *   or, asked to write it all the same, written with no backup taken, what lies past the new configuration in a block
 *   it erases put back as the remote held it, and the record the sync returns, with the backup it was given, saying
 *   what the remote holds so the next sync finds it holding that; and a record that says too little or states a write
 *   not yet whole compared as the full sequence compares; each with the full sequence on the same remote as its
 *   control. Every scenario but those runs the full sequence, as the bench does.
 * * **The table of demonstrated pairs**, `ConfigWriteModel.eraseShownOn`, and what the fast path does with it: a model
 *   on a build and a flash part in it written with no read around an erase, one outside it with every one, a listed
 *   build on a flash part not listed beside it among them. The table rests on the bench:
 *   every configuration write and block rehearsal goes through `writeBlock`, which reads both neighbouring blocks
 *   before each erase and after it and refuses at the first byte that moved, and each unit's writes ended whole, the
 *   spare Harmony One on 3.4, the Harmony 600 and 650 on 0.2, the Harmony 700 on 2.8 and the Harmony 665 on 0.5,
 *   each unit's test notes, and the journals of those writes record the flash id each unit reported, `1F:C8` on the
 *   One and `15:1C` on the four others. That every such erase stayed inside its block is the fact the reference states with this
 *   file as its footnote.
 * * **The door adds nothing to the bench's lists**, and `adoptionAnswer` says up front what a sync would refuse by the
 *   model and the build. Nor does a model on those lists join the door: the Harmony 665 is a bench unit of the writer,
 *   its sync built, and a record for one is refused before anything is opened.
 *
 * **What is not claimed.** Anything about a remote: the stand in keeps flash as an array and asserts the real rails,
 * `fake-classic-remote.ts`. A bench unit adopted and written through this door is the bench's to show.
 *
 * The runs that commit are processes of their own with the two write flags set, `sync-adopted-run.ts`; every other
 * run is in this process, where the flags are not set, which is itself the control for the first of them.
 */
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { proves } from '@freeharmony-sdk/testkit/proof';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

import { buildFromRecipe, recipe } from '@freeharmony-sdk/config/node';
import { isFileBasedRemote, isHarmony, skinId } from '@freeharmony-sdk/usb';
import { FILE_FAMILY_UNITS, MAX_TRANSFER } from '@freeharmony-sdk/usb/write';

import { ADOPTABLE_MODELS } from '../../src/adopt.ts';
import { bytesOfContent } from '../../src/adoption.ts';
import { SWITCHED_OFF } from '../../src/sync.ts';
import {
  ADOPTED_CONFIG_WRITE_MODELS, ADOPTED_WRITE_MODELS, CONFIG_WRITE_MODELS, CONFIG_WRITE_UNITS, ConfigWriteRefusal, TOUCH_SYNC_UNITS, adoptionAnswer,
  syncIsBuilt, writeConfiguration,
  type AdoptedConfigWrite,
} from '../../src/write.ts';
import { identityFor } from './fake-classic-remote.ts';
import { standInEnvironment } from './no-hardware.ts';
import { LATER_AT, runAdopted, runAdoptedCommitted, type AdoptedRun } from './sync-adopted-run.ts';
import { BUILT_AT } from './sync-attached-run.ts';

/** The stand in's calls that change a remote. */
const changes = (run: AdoptedRun): string[] => run.calls.filter((call) => /^(eraseFlash|writeFlash|invalidateCachedRegions|resetDevice)/.test(call));

/** Asserts a run was refused with nothing sent, the remote as it was, and the record given carried on the outcome. */
function refusedAsItWas(run: AdoptedRun, words: RegExp): void {
  assert.equal(run.outcome.result, 'refused', run.outcome.message);
  assert.equal(run.outcome.remote, 'as-before');
  assert.match(run.outcome.message ?? '', words);
  assert.deepEqual(changes(run), []);
  assert.equal(run.unchanged, true);
  assert.deepEqual(run.outcome.record, run.given, 'the record to keep is the one given');
}

test('a committed sync through a record writes each built model and ends with the record of what the remote holds', () => {
  // Each of these models has a bench unit that was adopted and written through its record, the route tested here.
  proves(6, ['harmony-one'], ['docs/test-notes/harmony-one.md#the-spare-adopted-and-written-through-its-record']);
  proves(6, ['harmony-600'], ['docs/test-notes/harmony-600.md#adopted-and-written-through-its-record']);
  proves(6, ['harmony-650'], ['docs/test-notes/harmony-650.md#adopted-and-written-through-its-record']);
  proves(6, ['harmony-700'], ['docs/test-notes/harmony-700.md#adopted-and-written-through-its-record']);
  proves(6, ['harmony-665'], ['docs/test-notes/harmony-665.md#adopted-and-written-through-its-record-26-november-2026']);
  const runs = runAdoptedCommitted([
    { commit: true, then: 'same' },
    { commit: true, model: 'Harmony 600', then: 'later' },
    { commit: true, model: 'Harmony 650' },
    { commit: true, model: 'Harmony 700', then: 'stale' },
    { commit: true, model: 'Harmony 665' },
  ]);
  const [same, later, , stale] = runs as [AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun];
  for (const run of runs) {
    assert.equal(run.outcome.result, 'written', run.outcome.message);
    // The first sync's configuration, but where a later one wrote over it.
    assert.equal(run.holdsTheBuild, run !== later);
    // The write's own order: the drop first, the restart last, and the blocks between.
    const sent = changes(run);
    assert.equal(sent[0], 'invalidateCachedRegions');
    assert.equal(sent.at(-1), 'resetDevice');
    // The record to keep: the backup unchanged, and what the remote now holds stated beside it.
    const record = run.outcome.record!;
    assert.deepEqual(record.backup, run.given.backup);
    assert.notEqual(record.written, undefined);
    // The record kept at the end, the last sync's, states what the remote holds; a refused sync's is the one given.
    assert.equal(run.recordMatchesTheRemote, run !== stale);
  }
  // The same document at the same moment through the record returned: the remote already holds it.
  assert.equal(same.second?.outcome.result, 'nothing-to-write');
  assert.deepEqual(same.second?.outcome.record, same.outcome.record);
  // A later moment through the record returned: written again, and the record moves on with the remote.
  assert.equal(later.second?.outcome.result, 'written', later.second?.outcome.message);
  assert.notDeepEqual(later.second?.outcome.record?.written, later.outcome.record?.written);
  // The record the first sync was given no longer says what the remote holds: refused, and nothing more was sent.
  assert.equal(stale.second?.outcome.result, 'refused');
  assert.match(stale.second?.outcome.message ?? '', new RegExp(ConfigWriteRefusal.BACKUP_NOT_CURRENT));
  assert.equal(stale.holdsTheBuild, true, 'the remote still holds the first sync\'s configuration');
});

test('a document of the other printing is written through each model\'s record, the configuration stating the record\'s number', () => {
  // The Harmony One, 600, 650 and 700 each come in two printings, one remote whose keys carry other words: a document
  // of the European printing, "Harmony 600 EMEA" of skin 73, through the record of a Harmony 600 that reports 71. The
  // configuration written states the number the remote reports, decision 23, and is the build of that document for
  // that number, so the remote holds what a build stating 71 gives. Until the sync compared models, each was refused
  // before anything was opened, the document's skin against the record's.
  const models = ['Harmony One', 'Harmony 600', 'Harmony 650', 'Harmony 700'] as const;
  const runs = runAdoptedCommitted(models.map((model) => ({ commit: true, model, twinDocument: true })));
  const reported = { 'Harmony One': 54, 'Harmony 600': 71, 'Harmony 650': 72, 'Harmony 700': 66 };
  for (const [k, run] of runs.entries()) {
    const model = models[k]!;
    assert.equal(run.outcome.result, 'written', `${model}: ${run.outcome.message}`);
    assert.equal(run.statedSkin, reported[model], model);
    assert.equal(run.holdsTheLastBuild, true, model);
    assert.equal(run.recordMatchesTheRemote, true, model);
  }
});

test('a write that grows past the configuration held, then one shorter than it, each from the record the last returned', () => {
  // Two generations on a Harmony One: the empty setup held, the test setup written over it, several blocks longer, so
  // the write erases blocks past the configuration the remote held, which the record holds a copy of; then the empty
  // setup again through the record that write returned, shorter than what the remote now holds.
  const [run] = runAdoptedCommitted([
    { commit: true, firstDocument: 'test-setup', then: 'later', secondDocument: 'empty' },
  ]) as [AdoptedRun];
  assert.equal(run.outcome.result, 'written', run.outcome.message);
  assert.ok(run.outcome.record?.written !== undefined);
  assert.equal(run.second?.outcome.result, 'written', run.second?.outcome.message);
  assert.notDeepEqual(run.second?.outcome.record?.written, run.outcome.record?.written);
  assert.deepEqual(run.second?.outcome.record?.backup, run.given.backup, 'the backup never moves');
  // The remote ends with the second build, and the record kept at the end says what the whole region holds.
  assert.equal(run.holdsTheLastBuild, true);
  assert.equal(run.recordMatchesTheRemote, true);
});

test('a write stopped part way is finished through the record it returned or handed its keeper, at whatever moment, and refused through the record from before', () => {
  // The twelfth transfer, past the stamps the two moments differ in, which sit some eighteen thousand bytes into the
  // first block: a stopped write whose part written bytes are the same at both moments is one the later build can
  // finish too, and rightly, since the block then holds nothing but its own bytes and erased ones.
  const [same, later, kept, before] = runAdoptedCommitted([
    { commit: true, failWrite: 12, then: 'same' },
    { commit: true, failWrite: 12, then: 'later' },
    { commit: true, failWrite: 12, then: 'kept' },
    { commit: true, failWrite: 12, then: 'stale' },
  ]) as [AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun];
  for (const run of [same, later, kept, before]) {
    assert.equal(run.outcome.result, 'failed', run.outcome.message);
    // The record a stopped write returns is the one it was given with the moment of its build, and so is the one its
    // keeper was handed before anything was opened: nothing was written whole.
    assert.deepEqual(run.outcome.record, { ...run.given, builtAt: BUILT_AT });
    assert.deepEqual(run.keptRecord, run.outcome.record);
  }
  // The same document through either record builds at the record's moment, whatever moment the sync is given,
  // recognises the blocks it left part written, and finishes; the record then states no moment.
  for (const run of [same, later, kept]) {
    assert.equal(run.second?.outcome.result, 'written', run.second?.outcome.message);
    assert.equal(run.holdsTheLastBuild, true);
    assert.equal(run.recordMatchesTheRemote, true);
    assert.equal(run.second?.outcome.record?.builtAt, undefined);
  }
  assert.ok(later.lines.some((line) => line.includes(`built at its moment, ${BUILT_AT}, and not at ${LATER_AT}`)));
  // The control: through the record from before the write, which states no moment, the build at another moment is
  // other bytes: the part written block matches neither, and nothing more is sent.
  assert.equal(before.second?.outcome.result, 'refused', before.second?.outcome.message);
  assert.match(before.second?.outcome.message ?? '', new RegExp(ConfigWriteRefusal.BACKUP_NOT_CURRENT));
  assert.equal(before.second?.outcome.remote, 'as-before');
  assert.equal(before.secondLeftAsItWas, true);
});

test('a child that commits gets the two write flags and no other switch, and refuses the cable', () => {
  // The environment: every `HARMONY_*` key of the parent's dropped, a made up one standing in for a switch a shell
  // exported, and only the two write flags set. Set and removed here; it is no switch any rail reads.
  process.env['HARMONY_STAND_IN_PROBE'] = '1';
  try {
    const env = standInEnvironment();
    assert.deepEqual(Object.keys(env).filter((key) => key.startsWith('HARMONY_')).sort(), ['HARMONY_ENABLE_WRITES', 'HARMONY_FIRST_WRITE']);
  } finally {
    delete process.env['HARMONY_STAND_IN_PROBE'];
  }
  // The refusal of the cable bites: a child that registers it and asks for the native module the transport lists and
  // opens remotes through is refused, and the module does not load. Nothing is listed or opened either way.
  const probe = execFileSync(process.execPath, [fileURLToPath(new URL('no-hardware.ts', import.meta.url))], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(probe), { loaded: false, asked: 1 });
});

test('without the write flags a committed sync through a record is refused with the remote as it was', async () => {
  assert.equal(process.env['HARMONY_ENABLE_WRITES'], undefined);
  const run = await runAdopted({ commit: true });
  refusedAsItWas(run, new RegExp(SWITCHED_OFF));
  assert.equal(run.unchanged, true);
  // The rail's own words, which name the switch, are in the journal and not in the outcome.
  assert.ok(run.lines.some((line) => /HARMONY_ENABLE_WRITES/.test(line)));
});

test('a dry run through a record compares every block of the configuration held and says what a commit would write', async () => {
  const run = await runAdopted({});
  assert.equal(run.outcome.result, 'dry-run', run.outcome.message);
  assert.deepEqual(run.outcome.record, run.given);
  assert.deepEqual(changes(run), []);
  // Every block of the configuration the record says the remote holds is read and compared, the ones the write leaves
  // as they are among them; the write's blocks all lie inside it here, the same document at another moment.
  const compared = run.words.filter((word) => word.startsWith('backup '));
  assert.equal(compared.at(-1), `backup ${run.heldBlocks}/${run.heldBlocks}`);
  assert.ok(run.erasedBlocks < run.heldBlocks, 'some block of the configuration is one the write leaves alone');
  assert.ok(run.lines.some((line) => /a block this write leaves as it is/.test(line)));
  // And not the whole region the record holds, which reaches the writable ceiling.
  assert.ok(run.heldBlocks < bytesOfContent(run.given.backup).length / 0x10000);
});

test('a record whose configuration\'s length cannot be read is compared over the whole region it holds', async () => {
  const run = await runAdopted({ headerUnreadable: true });
  const whole = bytesOfContent(run.given.backup).length / 0x10000;
  const compared = run.words.filter((word) => word.startsWith('backup '));
  // Every block of the region, the configuration's and every one past it, where a readable header compares fewer.
  assert.equal(compared.at(-1), `backup ${whole}/${whole}`, run.outcome.message);
  assert.ok(whole > run.heldBlocks);
});

test('another unit on the cable is refused before anything is written; the record\'s own unit is the control', async () => {
  const other = await runAdopted({ onCable: 2 });
  refusedAsItWas(other, /not the unit/);
  assert.equal(other.opened, 1);
  assert.equal((await runAdopted({ onCable: 1 })).outcome.result, 'dry-run');
});

test('a remote changed since the record is refused, in a block of its configuration the write leaves alone and in one it erases', async () => {
  const untouched = await runAdopted({ changedAt: 'untouched' });
  refusedAsItWas(untouched, new RegExp(ConfigWriteRefusal.BACKUP_NOT_CURRENT));
  const written = await runAdopted({ changedAt: 'written' });
  refusedAsItWas(written, new RegExp(ConfigWriteRefusal.BACKUP_NOT_CURRENT));
  // The control that the compare covers the configuration and not the whole region: a byte changed past it, in a
  // block the write leaves alone, is not compared, and the dry run goes through. The other control is the dry run
  // above, on the same remote unchanged.
  const remains = await runAdopted({ changedAt: 'remains' });
  assert.equal(remains.outcome.result, 'dry-run', remains.outcome.message);
});

// **The fast path**, `SyncRequest.checks: 'fast'`, what an application's sync through a record makes. Its claims, each
// against the full sequence on the same remote as the control:
//
// * a remote that holds what the record says is compared by its identity, the few bytes that say which configuration
//   it holds, and no block of its configuration is read to compare;
// * a changed stamp, a changed checksum and a changed byte the checksum covers each differ in that identity, and the
//   sync stops with `differs` before anything is erased, unless it was asked to write it all the same,
//   `whenTheRemoteDiffers: 'write'`, when it writes with no backup taken and puts back what lies past the new
//   configuration in the blocks it erases as the remote held it;
// * a record whose copy says too little, or that states a write not yet whole, is compared block by block as the full
//   sequence compares it, so a stopped write is still finished by recognising its own blocks.
//
// No sync takes a backup: every record a sync returns or hands its keeper holds the backup of the record it was given.

/** Asserts a run stopped at a remote that differs from its record: nothing sent, the remote as it was, the record given. */
function differsAsItWas(run: AdoptedRun): void {
  assert.equal(run.outcome.result, 'differs', run.outcome.message);
  assert.equal(run.outcome.remote, 'as-before');
  assert.match(run.outcome.message ?? '', /holds something other than its record says/);
  assert.deepEqual(changes(run), []);
  assert.equal(run.unchanged, true);
  assert.deepEqual(run.outcome.record, run.given, 'the record to keep is the one given');
}

test('on the fast path a remote holding what the record says is compared by its identity, and no block of its configuration is read', async () => {
  const fast = await runAdopted({ checks: 'fast' });
  const full = await runAdopted({});
  for (const run of [fast, full]) {
    assert.equal(run.outcome.result, 'dry-run', run.outcome.message);
    assert.deepEqual(changes(run), []);
  }
  // The full sequence reads every block of the configuration held, each once; the fast path reads its identity alone,
  // one read per range: the same document at another moment differs in its stamps only, all in the first block.
  assert.equal(full.bytesRead, full.heldBlocks * 0x10000);
  assert.equal(fast.readCount, 4);
  assert.ok(fast.bytesRead < 0x10000, `${fast.bytesRead} bytes read`);
  assert.ok(fast.lines.some((line) => /header, stamp, checksum, record read off the remote are the record's/.test(line)));
  assert.equal(fast.keptTheBackup, true);

  // What it does not see, the limit its doc comment states: a byte changed in a block the write leaves alone with the
  // checksum left as it was, a configuration the remote's own start check refuses already. The full sequence's
  // compare of that block is the control that the byte is there to see.
  const unseen = await runAdopted({ checks: 'fast', changedAt: 'untouched' });
  assert.equal(unseen.outcome.result, 'dry-run', unseen.outcome.message);
  refusedAsItWas(await runAdopted({ changedAt: 'untouched' }), new RegExp(ConfigWriteRefusal.BACKUP_NOT_CURRENT));
});

test('on the fast path the bytes past the configuration in a block the write erases are read and compared, and a change there stops the sync', async () => {
  // A write that grows past the configuration held erases blocks of remains, which no checksum covers: their bytes are
  // read and compared, and a byte changed there stops the sync, where the full sequence's compare refuses it.
  const grows = await runAdopted({ checks: 'fast', firstDocument: 'test-setup' });
  assert.equal(grows.outcome.result, 'dry-run', grows.outcome.message);
  assert.ok(grows.lines.some((line) => /lies past the configuration$/.test(line)));
  const remains = await runAdopted({ checks: 'fast', firstDocument: 'test-setup', changedAt: 'remains' });
  differsAsItWas(remains);
  // Asked to write it all the same, the dry run goes through, having read the blocks the write lands in.
  const anyway = await runAdopted({
    checks: 'fast',
    firstDocument: 'test-setup',
    changedAt: 'remains',
    whenTheRemoteDiffers: 'write',
  });
  assert.equal(anyway.outcome.result, 'dry-run', anyway.outcome.message);
  assert.ok(anyway.lines.some((line) => /asked to write it all the same, and takes no backup/.test(line)));
  refusedAsItWas(await runAdopted({ firstDocument: 'test-setup', changedAt: 'remains' }), new RegExp(ConfigWriteRefusal.BACKUP_NOT_CURRENT));
});

test('on the fast path a changed stamp, checksum or covered byte stops a committed sync with nothing erased, and asked to write it all the same it writes with no backup', () => {
  const changed = ['stamp', 'checksum', 'covered'] as const;
  const runs = runAdoptedCommitted([
    ...changed.map((changedAt) => ({ commit: true, checks: 'fast' as const, changedAt })),
    ...changed.map((changedAt) => ({
      commit: true,
      checks: 'fast' as const,
      changedAt,
      whenTheRemoteDiffers: 'write' as const,
    })),
  ]);
  for (const [k, run] of runs.slice(0, 3).entries()) {
    differsAsItWas(run);
    assert.equal(run.opened, 1, changed[k]);
  }
  for (const [k, run] of runs.slice(3).entries()) {
    const what = changed[k]!;
    assert.equal(run.outcome.result, 'written', `${what}: ${run.outcome.message}`);
    assert.ok(run.lines.some((line) => /asked to write it all the same, and takes no backup/.test(line)), what);
    assert.ok(!run.lines.some((line) => /the two reads are identical/.test(line)), what);
    // The remote holds the build, and the record kept says what its whole region holds, with the backup it was given.
    assert.equal(run.holdsTheBuild, true, what);
    assert.equal(run.recordMatchesTheRemote, true, what);
    assert.equal(run.keptTheBackup, true, what);
    assert.notEqual(run.outcome.record?.written, undefined, what);
  }
});

test('a write over a remote that differs puts back what lies past the new configuration in a block it erases as the remote held it, not as the record does', () => {
  // The test setup held and the empty setup synced, shorter: the build's last block is erased, and past the build in
  // it lies a byte of the configuration held that the remote changed since the record. The control is the record's
  // copy, which holds that byte otherwise, so a write from the copy would have changed it.
  const [run, stopped] = runAdoptedCommitted([
    { commit: true, checks: 'fast', heldDocument: 'test-setup', changedAt: 'pastTheBuild', whenTheRemoteDiffers: 'write' },
    { commit: true, checks: 'fast', heldDocument: 'test-setup', changedAt: 'pastTheBuild' },
  ]) as [AdoptedRun, AdoptedRun];
  assert.equal(run.outcome.result, 'written', run.outcome.message);
  assert.equal(run.holdsTheBuild, true);
  const past = run.pastTheBuild!;
  assert.notEqual(past.record, past.synced);
  assert.equal(past.after, past.synced);
  assert.ok(run.erases.length > 0);
  assert.equal(run.recordMatchesTheRemote, true);
  assert.equal(run.keptTheBackup, true);
  differsAsItWas(stopped);
});

test('on the full path the same three changes are refused with nothing written, whatever the request says of a remote that differs', async () => {
  for (const changedAt of ['stamp', 'checksum', 'covered'] as const) {
    const run = await runAdopted({ changedAt, whenTheRemoteDiffers: 'write' });
    refusedAsItWas(run, new RegExp(ConfigWriteRefusal.BACKUP_NOT_CURRENT));
  }
});

test('on the fast path a record whose copy says too little is compared over the whole region it holds, as the full sequence compares it', async () => {
  const fast = await runAdopted({ checks: 'fast', headerUnreadable: true });
  const full = await runAdopted({ headerUnreadable: true });
  const compared = (run: AdoptedRun): string[] => run.words.filter((word) => word.startsWith('backup '));
  assert.equal(fast.outcome.result, 'dry-run', fast.outcome.message);
  assert.deepEqual(compared(fast), compared(full));
  assert.equal(fast.bytesRead, full.bytesRead);
  assert.ok(fast.lines.some((line) => /is not compared by its identity, since no configuration can be read off it/.test(line)));
});

test('on the fast path a stopped write is finished through the record it returned, its blocks recognised, and a stale record stops the sync', () => {
  const [resumed, stale, staleWrite] = runAdoptedCommitted([
    { commit: true, checks: 'fast', failWrite: 12, then: 'same' },
    { commit: true, checks: 'fast', then: 'stale' },
    { commit: true, checks: 'fast', then: 'stale', whenTheRemoteDiffers: 'write' },
  ]) as [AdoptedRun, AdoptedRun, AdoptedRun];
  // The record states the stopped write's moment, so the rerun compares every block and recognises its own.
  assert.equal(resumed.outcome.result, 'failed', resumed.outcome.message);
  assert.equal(resumed.second?.outcome.result, 'written', resumed.second?.outcome.message);
  assert.ok(resumed.lines.some((line) => /a write through the record began and is not whole/.test(line)));
  assert.ok(resumed.lines.some((line) => /an interrupted write of this file/.test(line)));
  assert.equal(resumed.keptTheBackup, true);
  assert.equal(resumed.holdsTheLastBuild, true);
  assert.equal(resumed.recordMatchesTheRemote, true);
  // The record from before the first write no longer says what the remote holds: the second sync stops there, the
  // remote as the first left it, unless asked to write it all the same.
  assert.equal(stale.second?.outcome.result, 'differs', stale.second?.outcome.message);
  assert.equal(stale.second?.outcome.remote, 'as-before');
  assert.equal(stale.secondLeftAsItWas, true);
  assert.equal(staleWrite.second?.outcome.result, 'written', staleWrite.second?.outcome.message);
  assert.equal(staleWrite.holdsTheLastBuild, true);
  assert.equal(staleWrite.recordMatchesTheRemote, true);
  assert.equal(staleWrite.keptTheBackup, true);
});

test('after a write over a remote that differs the record the sync returns says what the remote holds, and a sync through it finds it holding that', () => {
  // The record from before the first write, given to a second sync at a later moment and asked to write it all the
  // same: the remote no longer holds what the record says, and the second sync writes it with no backup.
  const [run] = runAdoptedCommitted([{
    commit: true,
    checks: 'fast',
    then: 'stale',
    third: true,
    whenTheRemoteDiffers: 'write',
  }]) as [AdoptedRun];
  const second = run.second!;
  assert.equal(second.outcome.result, 'written', second.outcome.message);

  // The record it returns keeps the adoption's backup, and states what the remote holds now as written.
  assert.equal(run.keptTheBackup, true);
  assert.notEqual(second.outcome.record!.written, undefined);
  assert.equal(second.outcome.record!.builtAt, undefined);

  // Through that record, the same document at the same moment: the remote holds what it says, by its identity, so
  // nothing is written.
  const third = run.third!;
  assert.equal(third.outcome.result, 'nothing-to-write', third.outcome.message);
  assert.deepEqual(third.outcome.record, second.outcome.record);
  assert.equal(run.recordMatchesTheRemote, true);
  assert.equal(run.holdsTheLastBuild, true);
});

test('on the fast path a model, build and flash part of the table of demonstrated pairs is written with no read around an erase, and a pair outside it with every one', () => {
  // The table: each model the door writes, on the builds its bench unit was written on with every erase measured, each
  // with the flash id that unit reported in the journals of those writes. The Harmony 700's 2.5 has its write end read
  // and no write with its erases measured, so it is not in it, and the Harmony 885, written by the bench and not
  // through a record, has none.
  const shownOn = Object.fromEntries(Object.entries(CONFIG_WRITE_MODELS).map(([name, model]) => [name, 'eraseShownOn' in model ? model.eraseShownOn : []]));
  assert.deepEqual(shownOn, {
    'Harmony 885': [],
    'Harmony One': [{ firmware: '3.4', flash: '1F:C8' }],
    'Harmony 650': [{ firmware: '0.2', flash: '15:1C' }, { firmware: '0.4', flash: '15:1C' }],
    'Harmony 600': [{ firmware: '0.2', flash: '15:1C' }],
    'Harmony 700': [{ firmware: '2.8', flash: '15:1C' }],
    'Harmony 665': [{ firmware: '0.5', flash: '15:1C' }],
  });

  const [shown, unshown, full, otherPart, shown700, otherPart700] = runAdoptedCommitted([
    { commit: true, checks: 'fast', model: 'Harmony 650' },
    { commit: true, checks: 'fast', model: 'Harmony 700', recordFirmware: '2.5', remoteFirmware: 0x25 },
    { commit: true, model: 'Harmony 650' },
    // The build of the table on a part it does not list beside it: the 1 MiB part the Harmony 700's 2.8 package names
    // in its upgrade header, which no unit written has reported.
    { commit: true, checks: 'fast', model: 'Harmony 650', remoteFlash: [0x14, 0x1c] },
    { commit: true, checks: 'fast', model: 'Harmony 700' },
    { commit: true, checks: 'fast', model: 'Harmony 700', remoteFlash: [0x14, 0x1c] },
  ]) as [AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun];
  for (const run of [shown, unshown, full, otherPart, shown700, otherPart700]) {
    assert.equal(run.outcome.result, 'written', run.outcome.message);
    assert.equal(run.holdsTheBuild, true);
    assert.ok(run.erasedBlocks > 0);
  }
  // Per block erased, in the write phase: on a pair shown, the block's own read back alone; on a pair outside the
  // table, as on the full sequence, both neighbours before the erase and again after it, the erase's own check, the
  // block's read back and the block above after the write, seven blocks' worth.
  assert.equal(shown.writePhaseBytes, shown.erasedBlocks * 0x10000);
  assert.equal(shown700.writePhaseBytes, shown700.erasedBlocks * 0x10000);
  assert.equal(unshown.writePhaseBytes, unshown.erasedBlocks * 7 * 0x10000);
  assert.equal(full.writePhaseBytes, full.erasedBlocks * 7 * 0x10000);
  assert.equal(otherPart.writePhaseBytes, otherPart.erasedBlocks * 7 * 0x10000);
  assert.equal(otherPart700.writePhaseBytes, otherPart700.erasedBlocks * 7 * 0x10000);
  assert.ok(shown.lines.some((line) => /an erase stays inside its block on the Harmony 650 on firmware 0\.2 with flash part 15:1C/.test(line)));
  assert.ok(shown700.lines.some((line) => /an erase stays inside its block on the Harmony 700 on firmware 2\.8 with flash part 15:1C/.test(line)));
  for (const run of [unshown, otherPart, otherPart700]) {
    assert.ok(!run.lines.some((line) => /an erase stays inside its block/.test(line)));
    assert.ok(run.lines.some((line) => /the erase stayed inside its own block, measured on both sides/.test(line)));
  }
  // A unit of another part on a build of the table is told why its erases are measured.
  assert.ok(otherPart.lines.some((line) => /on firmware 0\.2 with flash part 15:1C only, and this remote reports 14:1C/.test(line)));
  assert.ok(otherPart700.lines.some((line) => /on firmware 2\.8 with flash part 15:1C only, and this remote reports 14:1C/.test(line)));
});

test('on the fast path each block is read back as it is written, a block that reads back wrong fails the write before the next erase, and the whole configuration is not read back again', () => {
  const [bad, good, fast, dry, full] = runAdoptedCommitted([
    { commit: true, checks: 'fast', firstDocument: 'test-setup', badWrite: 1 },
    { commit: true, checks: 'fast', firstDocument: 'test-setup' },
    { commit: true, checks: 'fast' },
    { checks: 'fast' },
    { commit: true },
  ]) as [AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun];

  // The control: the test setup grows past the configuration held, so a write of it erases fifteen blocks, from the
  // configuration's first upwards.
  assert.equal(good.outcome.result, 'written', good.outcome.message);
  assert.equal(good.erases.length, 15);
  // The first write of the first block does not take: its read back finds it, and no later block is erased.
  assert.equal(bad.outcome.result, 'failed', bad.outcome.message);
  assert.equal(bad.outcome.phase, 'write');
  assert.equal(bad.outcome.state, 'write-unfinished');
  assert.match(bad.outcome.message ?? '', /the read back differs at/);
  assert.deepEqual(bad.erases, good.erases.slice(0, 1));

  // The reads a commit sends past its dry run, on a pair of the table: one read of each block it wrote, and nothing
  // after the last; the full sequence reads the whole configuration again in its verify phase.
  assert.equal(fast.outcome.result, 'written', fast.outcome.message);
  assert.equal(full.outcome.result, 'written', full.outcome.message);
  assert.equal(fast.bytesRead - dry.bytesRead, fast.erasedBlocks * 0x10000);
  // In reads of at most a transfer each, as every read of the write is sent.
  assert.equal(fast.readCount - dry.readCount, fast.erasedBlocks * Math.ceil(0x10000 / MAX_TRANSFER));
  assert.equal(fast.verifyPhaseBytes, 0);
  assert.ok(full.verifyPhaseBytes > 0);
  assert.ok(fast.lines.some((line) => /so the configuration is not read back whole/.test(line)));
  assert.ok(full.lines.some((line) => /reads back byte for byte identical to the file/.test(line)));
});

test('a firmware build whose write end was not read is refused: the record\'s before anything is opened, the remote\'s before anything is sent', async () => {
  const stated = await runAdopted({ recordFirmware: '3.3' });
  refusedAsItWas(stated, /firmware 3\.3/);
  assert.equal(stated.opened, 0);
  const reported = await runAdopted({ remoteFirmware: 0x33 });
  refusedAsItWas(reported, new RegExp(ConfigWriteRefusal.BUILD_NOT_READ));
  assert.equal(reported.opened, 1);
  // The control: the record's own build, which the remote reports, is the dry run above.
});

test('a keeper or a model the path does not take is refused before anything is opened: a record for a write into flash given for a Harmony Touch, and a model outside the door\'s list', async () => {
  const touch = await runAdopted({ touchDocument: true });
  assert.equal(touch.outcome.result, 'refused');
  assert.match(touch.outcome.message ?? '', /adoption record for a write into flash/);
  assert.equal(touch.opened, 0);

  // The write's own refusal, asked directly: a Harmony 885 is written by the bench and not through a record. The
  // configuration is a Harmony One's, so the control below passes every check before the open.
  const bytes = (buildFromRecipe(recipe.create({ name: 'Harmony One', skin: 54 }), { builtAt: '2026-11-01T08:00:00' }) as { bytes: Uint8Array }).bytes;
  const region = new Uint8Array(Math.ceil(bytes.length / 0x10000) * 0x10000).fill(0xff);
  region.set(bytes, 0);
  let opened = 0;
  const request: AdoptedConfigWrite = {
    config: { name: 'a configuration', bytes },
    region: { name: 'a record', bytes: region },
    adopted: { model: 'Harmony 885', identity: identityFor(1), firmware: '4.4' },
    stamp: { kind: 'as-is' },
    commit: false,
    invalidate: true,
    restart: true,
    open: async () => {
      opened += 1;
      throw new Error('never opened');
    },
    saveStamped: () => undefined,
    say: () => undefined,
  };
  await assert.rejects(writeConfiguration(request), (error) => error instanceof ConfigWriteRefusal && /Harmony 885/.test(error.message));
  // A Harmony Touch is written through its record by an answered sync, never by this door into flash.
  await assert.rejects(writeConfiguration({ ...request, adopted: { ...request.adopted, model: 'Harmony Touch', firmware: '4.15.330' } }), (error) => error instanceof ConfigWriteRefusal && /Harmony Touch/.test(error.message));
  // And the bench's controls, and an identity of filler, through the door: each refused before anything is opened.
  await assert.rejects(writeConfiguration({ ...request, adopted: { ...request.adopted, model: 'Harmony One', firmware: '3.4' }, only: 'drop' }), ConfigWriteRefusal);
  await assert.rejects(writeConfiguration({ ...request, adopted: { ...request.adopted, model: 'Harmony One', firmware: '3.4' }, restart: false }), ConfigWriteRefusal);
  await assert.rejects(writeConfiguration({
    ...request, adopted: { model: 'Harmony One', firmware: '3.4', identity: new Uint8Array(64).fill(0xee) },
  }), (error) => error instanceof ConfigWriteRefusal && /no per unit value/.test(error.message));
  assert.equal(opened, 0);
  // The control: the same request for a Harmony One on its build gets as far as the open.
  await assert.rejects(writeConfiguration({ ...request, adopted: { ...request.adopted, model: 'Harmony One', firmware: '3.4' } }), /never opened/);
  assert.equal(opened, 1);
});

test('a Harmony 665 is written through an adoption record on the build its write end was read in, and refused on another before anything is opened', async () => {
  // Decision 56 puts the bench 665 on the writer's lists. A user's own remote is written through its record on a model
  // whose whole write was demonstrated on a unit, decision 47: the bench 665 took a document synced whole, the cache
  // drop to the restart, `docs/test-notes/harmony-665.md`, so the 665 is among the door's models, on 0.5 alone.
  assert.deepEqual(CONFIG_WRITE_MODELS['Harmony 665'], {
    architecture: 14,
    sequenceReadOn: ['0.5'],
    eraseShownOn: [{ firmware: '0.5', flash: '15:1C' }],
  });
  assert.deepEqual(CONFIG_WRITE_UNITS.h665, { name: 'the Harmony 665', model: 'Harmony 665' });
  assert.equal(syncIsBuilt({ name: 'Harmony 665', skin: 75 }), true);
  assert.ok((ADOPTED_CONFIG_WRITE_MODELS as readonly string[]).includes('Harmony 665'));
  assert.ok((ADOPTED_WRITE_MODELS as readonly string[]).includes('Harmony 665'));

  // Asked before trying, a 665 on 0.5 is adopted and written.
  const answer = adoptionAnswer({ skin: 75, firmware: '0.5' });
  assert.deepEqual([answer.model, answer.adopt, answer.write], ['Harmony 665', true, true]);

  // The write's own door, given a record for a 665 and a 665's own configuration.
  const bytes = (buildFromRecipe(recipe.create({ name: 'Harmony 665', skin: 75 }), { builtAt: BUILT_AT }) as { bytes: Uint8Array }).bytes;
  const region = new Uint8Array(Math.ceil(bytes.length / 0x10000) * 0x10000).fill(0xff);
  region.set(bytes, 0);
  let opened = 0;
  const request: AdoptedConfigWrite = {
    config: { name: 'a configuration', bytes },
    region: { name: 'a record', bytes: region },
    adopted: { model: 'Harmony 665', identity: identityFor(1), firmware: '0.4' },
    stamp: { kind: 'as-is' },
    commit: false,
    invalidate: true,
    restart: true,
    open: async () => {
      opened += 1;
      throw new Error('never opened');
    },
    saveStamped: () => undefined,
    say: () => undefined,
  };
  // On a build whose write end nobody read for a 665: refused before anything is opened.
  await assert.rejects(writeConfiguration(request), ConfigWriteRefusal);
  assert.equal(opened, 0);
  // The control: the same request on 0.5 gets as far as the open.
  await assert.rejects(writeConfiguration({ ...request, adopted: { ...request.adopted, firmware: '0.5' } }), /never opened/);
  assert.equal(opened, 1);
});

test('a damaged record is refused before anything is opened, with no record to keep on the outcome', async () => {
  const run = await runAdopted({ damaged: true });
  assert.equal(run.outcome.result, 'refused');
  assert.match(run.outcome.message ?? '', /digest/);
  assert.equal(run.opened, 0);
  assert.equal(run.outcome.record, undefined);
});

test('the door adds nothing to the bench\'s lists, and its models are models a record is taken of', () => {
  assert.deepEqual(Object.keys(CONFIG_WRITE_UNITS), ['h885_a', 'h885_b', 'one_spare', 'h650', 'h600', 'h700', 'h665']);
  assert.deepEqual([...TOUCH_SYNC_UNITS], ['touch']);
  assert.deepEqual(Object.keys(FILE_FAMILY_UNITS), ['h350', 'h300']);
  for (const model of ADOPTED_WRITE_MODELS) assert.ok(Object.hasOwn(ADOPTABLE_MODELS, model), model);
  assert.ok(!(ADOPTED_WRITE_MODELS as readonly string[]).includes('Harmony 885'));
  // Every model written through a record: the ones written into flash, the Harmony Touch, whose sync is answered, and
  // the Harmony 300 and 350, whose configuration is put on them as a file, `sync-attached-file.test.ts`.
  assert.deepEqual([...ADOPTED_WRITE_MODELS], [...ADOPTED_CONFIG_WRITE_MODELS, 'Harmony Touch', 'Harmony 300', 'Harmony 350']);
});

/**
 * What each bench unit enumerated with when the libraries listed it, opening nothing: the product id and the release
 * word of its device descriptor, and the model the walk below has to name. The values are each unit's own, recorded
 * in its test notes.
 */
const LISTED_ON_THE_BENCH = [
  { product: 0xc121, release: 0x1054, fileBased: false, model: 'Harmony One' },
  { product: 0xc122, release: 0x1071, fileBased: false, model: 'Harmony 600' },
  { product: 0xc122, release: 0x1072, fileBased: false, model: 'Harmony 650' },
  { product: 0xc122, release: 0x1075, fileBased: false, model: 'Harmony 665' },
  { product: 0xc122, release: 0x1066, fileBased: false, model: 'Harmony 700' },
  { product: 0xc124, release: 0x1104, fileBased: true, model: 'Harmony 350' },
  { product: 0xc12b, release: 0x1099, fileBased: true, model: 'Harmony Touch' },
] as const;

test('a remote found on the cable is named from its listing alone, before anything is opened', () => {
  proves(62, ['harmony-one'], ['docs/test-notes/harmony-one.md#the-spare-listed-by-the-libraries']);
  proves(62, ['harmony-600'], ['docs/test-notes/harmony-600.md#listed-by-the-libraries']);
  proves(62, ['harmony-650'], ['docs/test-notes/harmony-650.md#listed-by-the-libraries']);
  proves(62, ['harmony-665'], ['docs/test-notes/harmony-665.md#listed-by-the-libraries']);
  proves(62, ['harmony-700'], ['docs/test-notes/harmony-700.md#listed-by-the-libraries']);
  proves(62, ['harmony-350'], ['docs/test-notes/harmony-350.md#listed-by-the-libraries']);
  proves(62, ['harmony-touch'], ['docs/test-notes/harmony-touch.md#listed-by-the-libraries']);

  // The walk an application takes: which list the device is on by its product id, the skin out of the release word,
  // and the model's name out of the answer about that skin. Nothing here opens a device.
  for (const listed of LISTED_ON_THE_BENCH) {
    assert.equal(isHarmony(0x046d, listed.product), !listed.fileBased, listed.model);
    assert.equal(isFileBasedRemote(0x046d, listed.product), listed.fileBased, listed.model);
    assert.equal(adoptionAnswer({ skin: skinId(listed.release) }).model, listed.model);
  }

  // The 600, 650, 665 and 700 share a product id, so the release word alone tells them apart, and a word that is no
  // release names none.
  assert.equal(new Set(LISTED_ON_THE_BENCH.filter((listed) => listed.product === 0xc122).map((listed) => listed.model)).size, 4);
  assert.equal(adoptionAnswer({ skin: skinId(0x10a1) }).model, undefined);
});

test('asked before trying: whether a remote can be adopted and written, and why not', () => {
  assert.deepEqual(adoptionAnswer({ skin: 54 }), { model: 'Harmony One', adopt: true, write: true, builds: ['3.4'], supportedFirmware: '3.4' });
  assert.deepEqual(adoptionAnswer({ skin: 59, firmware: '3.4' }), { model: 'Harmony One', adopt: true, write: true, builds: ['3.4'], supportedFirmware: '3.4', runsSupportedFirmware: true });
  // A build nobody has read: adopted, and not written, and the words say both.
  const unread = adoptionAnswer({ skin: 66, firmware: '2.7' });
  assert.deepEqual([unread.adopt, unread.write, unread.reason], [true, false, 'build-not-read']);
  assert.match(unread.message ?? '', /can be adopted/);
  assert.match(unread.message ?? '', /not written/);
  // And what onboarding asks next: the firmware on the list for the model, and that putting it on first makes the
  // remote written, since its build is one whose write end was read.
  assert.deepEqual([unread.supportedFirmware, unread.runsSupportedFirmware, unread.installFirst], ['2.8', false, true]);
  assert.equal(adoptionAnswer({ skin: 66, firmware: '2.8' }).write, true);
  // And the build a Harmony 700 ran before Logitech's last update is read too.
  assert.equal(adoptionAnswer({ skin: 66, firmware: '2.5' }).write, true);
  // A Harmony Touch is adopted and written on the build whose request names were read, and on no other build is it
  // adopted either, since adopting one is a sync.
  assert.deepEqual(adoptionAnswer({ skin: 99 }), { model: 'Harmony Touch', adopt: true, write: true, builds: ['4.15.330'] });
  assert.equal(adoptionAnswer({ skin: 99, firmware: '4.15.330' }).write, true);
  const touch = adoptionAnswer({ skin: 99, firmware: '4.15.329' });
  assert.deepEqual([touch.adopt, touch.write, touch.reason], [false, false, 'build-not-read']);
  assert.match(touch.message ?? '', /adopting one is a sync/);
  // The control: the libraries support no Touch firmware, so no install would make it written.
  assert.deepEqual([touch.supportedFirmware, touch.runsSupportedFirmware, touch.installFirst], [undefined, undefined, false]);
  assert.equal(adoptionAnswer({ skin: 17 }).reason, 'model-not-built');
  // A Harmony 350 is adopted and written through its record, its file put on it, `sync-attached-file.test.ts`.
  assert.deepEqual([adoptionAnswer({ skin: 104 }).adopt, adoptionAnswer({ skin: 104 }).write], [true, true]);
  assert.equal(adoptionAnswer({ skin: 54, identity: new Uint8Array(64).fill(0xee) }).reason, 'identity-not-readable');
  assert.equal(adoptionAnswer({ skin: 54, identity: identityFor(1) }).write, true);
  assert.equal(adoptionAnswer({ skin: undefined }).reason, 'model-not-built');
  // No answer names a command, a path or a switch.
  for (const skin of [17, 54, 66, 99, 104, 999]) assert.doesNotMatch(adoptionAnswer({ skin, firmware: '0.0' }).message ?? '', /HARMONY_|\bnode\b|\.ts\b/);
});
