/**
 * The two options of a sync through an adoption record, `SyncRequest.force` and `SyncRequest.noBackup`, against the
 * stand ins for a remote on the cable: a configuration written into flash, and a Harmony 300 or 350's file. No remote
 * is touched by any of this, and every identity is made up. The pretend remotes of every model take the same options,
 * `sync-adopted-pretend.test.ts`.
 *
 * **What is claimed into flash**, each with a control on the same remote:
 *
 * * **A remote that differs from its record ends `differs` without force, and is written with it**, on the fast path
 *   and on the full sequence alike: what the remote held when it was synced is read as an adoption reads it, handed
 *   the keeper as the record's backup before the first erase, and is the backup of the record the sync returns, which
 *   states what the remote then holds. A remote that holds what its record says is synced as ever, its backup kept.
 *   A dry run with force reads and compares and keeps nothing.
 * * **With no backup nothing is compared and no backup is read**: of the flash, only the bytes past the new
 *   configuration in its last block are read before the first erase, every block of the new configuration is erased
 *   and written whatever the remote held, each read back as it is written, and the remote's bytes past the
 *   configuration are written back as it held them, not as the record's copy holds them.
 * * **The rails still refuse a unit that is not the record's**, with either option, with nothing sent and nothing read
 *   for a backup.
 *
 * **What is claimed for a Harmony 350's file**: a remote holding another configuration than its record says ends
 * `differs` without force, and with it its file is read afresh as an adoption reads it, handed the keeper as the
 * record's backup and written; with no backup the file is neither read nor judged before the open for writing and is
 * still read back whole after it; and another unit is refused with either option, nothing erased.
 *
 * **What is not claimed.** Anything about a remote: the stand in keeps flash as an array and asserts the real rails,
 * `fake-classic-remote.ts`. The runs that commit are processes of their own with the two write flags set,
 * `sync-adopted-run.ts`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { ConfigWriteRefusal } from '../../src/write.ts';
import { runAdopted, runAdoptedCommitted, type AdoptedRun } from './sync-adopted-run.ts';
import { runFileSync, runFileSyncCommittedAll, type FileRun } from './sync-attached-file-run.ts';

/** The stand in's calls that change a remote. */
const changes = (run: AdoptedRun): string[] => run.calls.filter((call) => /^(eraseFlash|writeFlash|invalidateCachedRegions|resetDevice)/.test(call));

/** The line a sync asked to force writes once it has taken the remote's region as the record's backup. */
const FRESH = /the two reads are identical, on firmware .*: from here the record's backup is what the remote holds now/;

test('a remote that differs from its record ends differs without force, and with it is read afresh as the record\'s backup and written', () => {
  const [stopped, fast, full, holds] = runAdoptedCommitted([
    { commit: true, checks: 'fast', changedAt: 'stamp' },
    { commit: true, checks: 'fast', changedAt: 'stamp', force: true },
    // A byte the write leaves alone changed with the checksum restamped, as a program that saves a configuration leaves
    // it: one whose checksum fails is no configuration an adoption reads, so no backup is taken of it.
    { commit: true, checks: 'full', changedAt: 'covered', force: true },
    { commit: true, checks: 'fast', force: true },
  ]) as [AdoptedRun, AdoptedRun, AdoptedRun, AdoptedRun];

  // The control: without force the sync stops there, nothing sent, the record given carried on.
  assert.equal(stopped.outcome.result, 'differs', stopped.outcome.message);
  assert.deepEqual(changes(stopped), []);
  assert.equal(stopped.unchanged, true);
  assert.deepEqual(stopped.outcome.record, stopped.given);

  // Forced, on the fast path and on the full sequence: written, through a backup of what the remote held when synced.
  for (const run of [fast, full]) {
    assert.equal(run.outcome.result, 'written', run.outcome.message);
    assert.equal(run.holdsTheBuild, true);
    assert.ok(run.lines.some((line) => FRESH.test(line)));
    // The keeper was handed the fresh backup before the write, and the record returned holds it, the earlier one gone.
    assert.equal(run.keptTheRemotesRegion, true);
    assert.equal(run.returnedTheRemotesRegion, true);
    assert.notDeepEqual(run.outcome.record!.backup, run.given.backup);
    // The record returned states what the remote now holds, and no moment of a write left unfinished.
    assert.equal(run.recordMatchesTheRemote, true);
    assert.equal(run.outcome.record!.builtAt, undefined);
    // The keeper was asked twice: the build with the record given, then with the record of the fresh backup.
    assert.equal(run.kept, 2);
  }

  // A remote that holds what its record says is synced as ever: no read for a backup, the backup kept.
  assert.equal(holds.outcome.result, 'written', holds.outcome.message);
  assert.ok(!holds.lines.some((line) => FRESH.test(line)));
  assert.equal(holds.keptTheBackup, true);
  assert.equal(holds.kept, 1);
});

test('a dry run with force reads the remote afresh, says what a commit would write, and keeps nothing', async () => {
  const run = await runAdopted({ checks: 'fast', changedAt: 'stamp', force: true });
  assert.equal(run.outcome.result, 'dry-run', run.outcome.message);
  assert.ok(run.lines.some((line) => FRESH.test(line)));
  assert.deepEqual(changes(run), []);
  assert.equal(run.kept, 0);
  assert.deepEqual(run.outcome.record, run.given, 'a dry run returns the record it was given');
  // The control: the same dry run without force stops at the remote that differs.
  assert.equal((await runAdopted({ checks: 'fast', changedAt: 'stamp' })).outcome.result, 'differs');
});

test('with no backup nothing is compared and no backup read, every block of the configuration is written, and each is read back', () => {
  const [bare, past, fast] = runAdoptedCommitted([
    { commit: true, changedAt: 'stamp', noBackup: true },
    { commit: true, heldDocument: 'test-setup', changedAt: 'pastTheBuild', noBackup: true },
    { commit: true, checks: 'fast' },
  ]) as [AdoptedRun, AdoptedRun, AdoptedRun];

  // A remote that differs from its record is written all the same: nothing compared it.
  assert.equal(bare.outcome.result, 'written', bare.outcome.message);
  assert.equal(bare.holdsTheBuild, true);
  assert.ok(bare.lines.some((line) => /nothing was compared before the erase and no backup was read/.test(line)));
  assert.ok(!bare.lines.some((line) => /read off the remote are the record's|every block matches/.test(line)));

  // No backup read: before the first erase only the bytes past the configuration in its last block, under a block.
  assert.ok(bare.beforeWriteBytes < 0x10000, `${bare.beforeWriteBytes} bytes read before the write`);
  // The control: the fast path reads the remote's identity first, and nothing written with no backup reads more.
  assert.ok(fast.beforeWriteBytes > 0);

  // Every block of the configuration erased, where the fast path erases only those that differ, and each read back
  // once as it is written, the whole configuration not read again.
  assert.equal(bare.erases.length, bare.builtBlocks);
  assert.ok(fast.erases.length < bare.erases.length, `${fast.erases.length} erased on the fast path`);
  assert.equal(bare.writePhaseBytes, bare.erases.length * 0x10000);
  assert.equal(bare.verifyPhaseBytes, 0);

  // The record returned keeps the backup it had and states what the remote now holds.
  assert.equal(bare.keptTheBackup, true);
  assert.equal(bare.recordMatchesTheRemote, true);

  // What lies past the new configuration in its last block is written back as the remote held it, not as the record's
  // copy holds it.
  assert.equal(past.outcome.result, 'written', past.outcome.message);
  const kept = past.pastTheBuild!;
  assert.notEqual(kept.record, kept.synced);
  assert.equal(kept.after, kept.synced);
});

test('the rails refuse a unit that is not the record\'s with either option, with nothing sent and no backup read', async () => {
  for (const options of [{ force: true }, { noBackup: true }]) {
    const other = await runAdopted({ onCable: 2, changedAt: 'stamp', ...options });
    assert.equal(other.outcome.result, 'refused', other.outcome.message);
    assert.match(other.outcome.message ?? '', /not the unit/);
    assert.deepEqual(changes(other), []);
    assert.equal(other.unchanged, true);
    assert.equal(other.bytesRead, 0);
    assert.equal(other.opened, 1);
    assert.deepEqual(other.outcome.record, other.given);
    // The control: the record's own unit, the same remote otherwise, goes through to the dry run.
    const own = await runAdopted({ onCable: 1, changedAt: 'stamp', ...options });
    assert.equal(own.outcome.result, 'dry-run', own.outcome.message);
  }
  // And a refusal that is not a remote that differs is never answered with a fresh backup: another build, refused.
  const build = await runAdopted({ remoteFirmware: 0x33, changedAt: 'stamp', force: true });
  assert.equal(build.outcome.result, 'refused', build.outcome.message);
  assert.ok(!build.lines.some((line) => FRESH.test(line)));
  assert.doesNotMatch(build.outcome.message ?? '', new RegExp(ConfigWriteRefusal.BACKUP_NOT_CURRENT));
});

test('a Harmony 350 holding another configuration than its record ends differs without force, and with it is read afresh as the record\'s backup and written', () => {
  const [stopped, forced] = runFileSyncCommittedAll([
    { commit: true, keeper: 'adopted-file', remoteHolds: 'other' },
    { commit: true, keeper: 'adopted-file', remoteHolds: 'other', force: true },
  ]) as [FileRun, FileRun];

  // The control: without force the sync stops before the open that erases.
  assert.equal(stopped.outcome.result, 'differs', stopped.outcome.message);
  assert.equal(stopped.erased, false);

  // Forced: read twice as an adoption reads it, the keeper handed that record, then written through it.
  assert.equal(forced.outcome.result, 'written', forced.outcome.message);
  assert.equal(forced.holdsTheBuild, true);
  assert.ok(forced.lines.some((line) => FRESH.test(line)));
  assert.notDeepEqual(forced.keptRecord?.backup, forced.given!.backup);
  assert.deepEqual(forced.outcome.record?.backup, forced.keptRecord?.backup);
  assert.equal(forced.recordMatchesTheRemote, true);
});

test('a Harmony 350 written with no backup has its file neither read nor judged before the open, and read back whole after it', async () => {
  const [bare] = runFileSyncCommittedAll([
    { commit: true, keeper: 'adopted-file', remoteHolds: 'other', noBackup: true },
  ]) as [FileRun];
  assert.equal(bare.outcome.result, 'written', bare.outcome.message);
  assert.equal(bare.holdsTheBuild, true);
  assert.ok(bare.lines.some((line) => /its \/cfg\/usercfg is not read, as asked/.test(line)));
  assert.ok(bare.lines.some((line) => /neither read nor judged, and is erased with no copy kept/.test(line)));
  assert.ok(!bare.lines.some((line) => /serves \/cfg\/usercfg as|usercfg \d+ bytes/.test(line)));
  // The file written is read back whole, as on every write.
  assert.ok(bare.lines.some((line) => /^verified: \d+ bytes read back identical/.test(line)));
  assert.deepEqual(bare.outcome.record?.backup, bare.given!.backup);
  assert.equal(bare.recordMatchesTheRemote, true);

  // The control: the same dry run without the option reads the file and stops at the remote that differs.
  assert.equal((await runFileSync({ keeper: 'adopted-file', remoteHolds: 'other' })).outcome.result, 'differs');
});

test('another Harmony 350 than the record\'s is refused with either option, nothing erased and no backup read', async () => {
  for (const options of [{ force: true }, { noBackup: true }]) {
    const other = await runFileSync({ keeper: 'adopted-file', remoteHolds: 'other', onCable: 2, ...options });
    assert.equal(other.outcome.result, 'refused', other.outcome.message);
    assert.equal(other.unchanged, true);
    assert.ok(!other.lines.some((line) => FRESH.test(line)));
    // The control: the record's own unit goes through to the dry run.
    const own = await runFileSync({ keeper: 'adopted-file', remoteHolds: 'other', ...options });
    assert.equal(own.outcome.result, 'dry-run', own.outcome.message);
  }
});
